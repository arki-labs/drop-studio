import { describe, expect, it, vi } from 'vitest';

import type { XrayEnvelope, XraySpan } from './types';
import { XrayStore } from './store';
import { SYSTEM_VISITOR } from './types';

function span(overrides: Partial<XraySpan> & Pick<XraySpan, 'spanId'>): XraySpan {
  return {
    traceId: 't1',
    name: 'test',
    kind: 'internal',
    startMs: 1,
    endMs: 2,
    durationMs: 1,
    status: 'ok',
    pkg: '@arki/dot',
    scope: 'test',
    attributes: {},
    events: [],
    ...overrides,
  };
}

describe('XrayStore', () => {
  it('keeps visitors apart: a visitor never sees another visitor’s spans', () => {
    const store = new XrayStore();
    store.publish(span({ spanId: 'a' }), 'v_a');
    store.publish(span({ spanId: 'b' }), 'v_b');
    expect(store.snapshot('v_a').map(s => s.spanId)).toEqual(['a']);
    expect(store.snapshot('v_b').map(s => s.spanId)).toEqual(['b']);
  });

  it('shows system spans (boot) to every visitor, oldest first', () => {
    const store = new XrayStore();
    store.publish(span({ spanId: 'boot', startMs: 0 }), SYSTEM_VISITOR);
    store.publish(span({ spanId: 'req', startMs: 5 }), 'v_a');
    expect(store.snapshot('v_a').map(s => s.spanId)).toEqual(['boot', 'req']);
  });

  it('fans out live spans to the visitor and system spans to everyone', () => {
    const store = new XrayStore();
    const seen: XrayEnvelope[] = [];
    const unsubscribe = store.subscribe('v_a', envelope => seen.push(envelope));
    store.publish(span({ spanId: 'mine' }), 'v_a');
    store.publish(span({ spanId: 'theirs' }), 'v_b');
    store.publish(span({ spanId: 'boot' }), SYSTEM_VISITOR);
    unsubscribe();
    store.publish(span({ spanId: 'after' }), 'v_a');
    expect(seen.map(e => (e.type === 'span' ? e.span.spanId : e.type))).toEqual(['mine', 'boot']);
  });

  it('drops the oldest spans past capacity so a long session cannot grow memory', () => {
    const store = new XrayStore({ capacity: 3 });
    for (const id of ['1', '2', '3', '4', '5']) store.publish(span({ spanId: id, startMs: Number(id) }), 'v_a');
    expect(store.snapshot('v_a').map(s => s.spanId)).toEqual(['3', '4', '5']);
  });

  it('clear empties the visitor bucket and notifies listeners', () => {
    const store = new XrayStore();
    const listener = vi.fn();
    store.subscribe('v_a', listener);
    store.publish(span({ spanId: 'x' }), 'v_a');
    store.clear('v_a');
    expect(store.snapshot('v_a')).toEqual([]);
    expect(listener).toHaveBeenLastCalledWith({ type: 'clear' });
  });

  it('evicts the longest-idle visitor without a listener once maxVisitors is exceeded, never system', () => {
    const store = new XrayStore({ maxVisitors: 2 });
    store.publish(span({ spanId: 'boot' }), SYSTEM_VISITOR);
    store.publish(span({ spanId: 'a' }), 'v_a');
    store.subscribe('v_b', vi.fn());
    store.publish(span({ spanId: 'b' }), 'v_b');
    // v_a is idle and unwatched → the first to go; v_b has an open stream.
    store.publish(span({ spanId: 'c' }), 'v_c');
    expect(store.size).toBe(3);
    expect(store.snapshot('v_a')).toEqual([span({ spanId: 'boot' })]);
    expect(store.snapshot('v_b').map(s => s.spanId)).toEqual(['boot', 'b']);
    expect(store.snapshot('v_c').map(s => s.spanId)).toEqual(['boot', 'c']);
  });
});

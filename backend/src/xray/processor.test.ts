import { context, ROOT_CONTEXT, SpanStatusCode } from '@opentelemetry/api';
import { AsyncLocalStorageContextManager } from '@opentelemetry/context-async-hooks';
import { BasicTracerProvider } from '@opentelemetry/sdk-trace-base';
import { beforeAll, describe, expect, it } from 'vitest';

import { XraySpanProcessor } from './processor';
import { XrayStore } from './store';
import { withVisitor } from './visitor';

// WHY: the X-ray rail is public. A raw error message or stack can carry file
// paths, SQL or secrets, so outside development a visitor must only see the
// error type and the failure code the app chose to show.
describe('the X-ray outside development', () => {
  const record = (exposeErrors: boolean, failureCode?: string) => {
    const store = new XrayStore();
    const provider = new BasicTracerProvider({ spanProcessors: [new XraySpanProcessor(store, { exposeErrors })] });
    const parent = withVisitor('v_x', () => context.active(), ROOT_CONTEXT);
    const span = provider.getTracer('test').startSpan('rpc.generate', {}, parent);
    if (failureCode) span.setAttribute('failure.code', failureCode);
    span.recordException(new Error('ENOENT: /srv/app/.local/db/secret.sql'));
    span.setStatus({ code: SpanStatusCode.ERROR, message: 'ENOENT: /srv/app/.local/db/secret.sql' });
    span.end();
    const [published] = store.snapshot('v_x');
    if (!published) throw new Error('no span published');
    return published;
  };

  beforeAll(() => {
    context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());
  });

  it('sends no stack trace and no raw message of an unexpected error', () => {
    const span = record(false);
    const exception = span.events.find(event => event.name === 'exception');
    expect(exception?.attributes['exception.stacktrace']).toBeUndefined();
    expect(exception?.attributes['exception.message']).toBe('Error');
    expect(span.statusMessage).toBe('unexpected_error');
    expect(JSON.stringify(span)).not.toContain('/srv/app');
  });

  it('shows the failure code of an expected failure', () => {
    expect(record(false, 'ai.generation_failed').statusMessage).toBe('ai.generation_failed');
  });

  it('keeps the details in development, where the developer needs them', () => {
    const span = record(true);
    expect(span.statusMessage).toContain('ENOENT');
    const exception = span.events.find(event => event.name === 'exception');
    expect(exception?.attributes['exception.stacktrace']).toBeTypeOf('string');
  });
});

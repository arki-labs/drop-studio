import { describe, expect, it } from 'vitest';

import { authSearchSchema } from './redirect';

/**
 * After sign-in the browser goes to `?redirect=`. Anything a browser would
 * read as another host turns the sign-in page into a phishing link, so only
 * pages on this site may pass.
 */
describe('sign-in redirect', () => {
  const redirectOf = (redirect: string) => authSearchSchema.parse({ redirect }).redirect;

  it.each([
    ['backslash host', '/\\evil.com'],
    ['tab before the host', '/\t/evil.com'],
    ['protocol-relative', '//evil.com'],
    ['absolute URL', 'https://evil.com'],
    ['script URL', 'javascript:alert(1)'],
    ['dot segment before the host', '/.//evil.com'],
    ['dot-dot segment before the host', '/..//evil.com'],
    ['this origin with a double slash path', 'https://drop-studio.invalid//evil.com'],
  ])('drops a redirect to another host: %s', (_label, redirect) => {
    expect(redirectOf(redirect)).toBeUndefined();
  });

  it('keeps encoded slashes as a path on this site, never a host', () => {
    expect(redirectOf('/%2F%2Fevil.com')).toBe('/%2F%2Fevil.com');
  });

  it('passes a page on this site unchanged, with its query and fragment', () => {
    expect(redirectOf('/studio?x=1#a')).toBe('/studio?x=1#a');
  });
});

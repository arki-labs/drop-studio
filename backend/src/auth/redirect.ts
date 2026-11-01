import { z } from '@arki/contracts';

/** A stand-in origin to resolve against. Never served; only compared. */
const PLACEHOLDER_ORIGIN = 'https://drop-studio.invalid';

/**
 * Where to go after signing in: a page on this site, or nothing.
 *
 * The value is resolved the way a browser would resolve it against this
 * site, and kept only when the origin did not change. That rejects every
 * spelling a browser turns into another host (`//evil.com`, `/\evil.com`,
 * `/<tab>/evil.com`, `https://evil.com`, `javascript:…`), which a "starts
 * with one slash" check lets through. The output is rebuilt from the parsed
 * URL (`pathname + search + hash`) and checked again, so what is used is
 * what was checked.
 *
 * Browser-safe: the web app's sign-in and sign-up routes validate their
 * search with it.
 */
/** The path, query and fragment of `value` resolved against this site; `undefined` when it leaves the site. */
function resolveOnSite(value: string): string | undefined {
  if (!URL.canParse(value, PLACEHOLDER_ORIGIN)) return undefined;
  const url = new URL(value, PLACEHOLDER_ORIGIN);
  return url.origin === PLACEHOLDER_ORIGIN ? `${url.pathname}${url.search}${url.hash}` : undefined;
}

/** Exactly one leading slash: `//host` and `/\host` are other sites to a browser. */
const ONE_LEADING_SLASH = /^\/(?![/\\])/;

export const sameSitePath = z.string().transform((value, ctx) => {
  const path = resolveOnSite(value);
  // Normalising can itself produce `//host` (`/.//evil.com`), so the result must
  // start with one slash and resolve to itself: same origin, same string.
  if (path === undefined || !ONE_LEADING_SLASH.test(path) || resolveOnSite(path) !== path) {
    ctx.addIssue({ code: 'custom', message: 'Not a page on this site' });
    return z.NEVER;
  }
  return path;
});

/** The search of the sign-in and sign-up pages. A redirect that is not a page on this site is dropped. */
export const authSearchSchema = z.object({ redirect: sameSitePath.optional().catch(undefined) });

/** The studio is where merchants sign in to go. */
export const DEFAULT_AFTER_SIGN_IN = '/studio';

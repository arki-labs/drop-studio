import { z } from 'zod';

/**
 * Where to go after signing in: a path on this site only. Anything else
 * (another host, `//evil.example`) is dropped, so the link cannot send a
 * merchant off-site.
 */
const localPath = z.string().regex(/^\/(?!\/)/, 'A path on this site');

export const authSearchSchema = z.object({ redirect: localPath.optional().catch(undefined) });

/** The studio is where merchants sign in to go. */
export const DEFAULT_AFTER_SIGN_IN = '/studio';

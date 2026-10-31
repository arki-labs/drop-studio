import type { PrincipalOf } from '@arki/auth';
import type { AuthOf } from '@arki/auth/dot';
import { auth } from '@arki/auth/dot';
import { tanstackStart } from '@arki/auth/tanstack-start';
import { logTransport } from '@arki/mail';
import { mail } from '@arki/mail/dot';

import { env } from '../env';
import { authDefinition } from './definition';
import { authTables } from './schema';

/**
 * The mailer the auth needs (password reset sends a link). The demo has no
 * mail service: `logTransport` sends nothing and logs each mail at debug level
 * (`DEBUG=arki:mail`). Swap in a real transport from `@arki/mail` to send.
 */
export const mailer = mail(() => ({ transport: logTransport(), from: 'Drop Studio <studio@drop-studio.local>' }));

/**
 * Sign-in as a DOT unit. It takes `db` and `mail` from the graph and serves
 * `/api/auth/*` (see `web/src/routes/api/auth.$.ts`).
 *
 * The sign-in rate limit counts in memory, per process. That is right for
 * this demo, which runs as one process (PGlite allows one per data folder).
 * A second replica would need a shared store (`rateLimit: { store: kv }`).
 */
export const authn = auth(authDefinition, {
  tables: authTables,
  rateLimit: { store: 'memory' },
  runtime: () => ({
    url: env.APP_URL,
    secret: env.AUTH_SECRET,
    production: env.NODE_ENV === 'production',
  }),
  plugins: [tanstackStart()],
});

export type Auth = AuthOf<typeof authn>;
export type Principal = PrincipalOf<Auth>;

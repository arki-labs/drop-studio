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

/** Accounts one client address may create per window. Tight: sign-up is open and every account gets a model budget. */
export const SIGN_UP_BUDGET = { limit: 5, windowSeconds: 60 * 60 } as const;

/**
 * Sign-in as a DOT unit. It takes `db` and `mail` from the graph and serves
 * `/api/auth/*` (see `web/src/routes/api/auth.$.ts`).
 *
 * Rate limits are the engine's own, keyed by client address. Sign-in gets the
 * engine default (3 tries per 10 seconds); sign-up gets `SIGN_UP_BUDGET`
 * through a plugin rule, the engine's way to tighten one route. The address
 * comes from `CLIENT_IP_HEADER` when set, else from `x-forwarded-for` (in
 * development and tests with neither, every request counts as 127.0.0.1).
 * Behind a proxy, set `CLIENT_IP_HEADER` to the header the proxy writes, or
 * a client can pick a new address per request by forging the header.
 *
 * The counts live in memory, per process. That is right for this demo, which
 * runs as one process (PGlite allows one per data folder). A second replica
 * would need a shared store (`rateLimit: { store: kv }`).
 */
export const authn = auth(authDefinition, {
  tables: authTables,
  rateLimit: { store: 'memory' },
  runtime: () => ({
    url: env.APP_URL,
    secret: env.AUTH_SECRET,
    production: env.NODE_ENV === 'production',
    ...(env.CLIENT_IP_HEADER !== undefined && { clientIp: { header: env.CLIENT_IP_HEADER } }),
  }),
  plugins: [
    tanstackStart(),
    {
      id: 'drop-studio-sign-up-limit',
      rateLimit: [
        {
          pathMatcher: path => path === '/sign-up/email',
          window: SIGN_UP_BUDGET.windowSeconds,
          max: SIGN_UP_BUDGET.limit,
        },
      ],
    },
  ],
});

export type Auth = AuthOf<typeof authn>;
export type Principal = PrincipalOf<Auth>;

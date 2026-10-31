import { dbMigrations } from '@arki/db/dot';
import { defineApp } from '@arki/dot';
import { log } from '@arki/dot/log';
import { asyncContext, fromEnv, stdout } from '@arki/log/node';

import type { relations } from './db';
import { authn, mailer } from './auth/unit';
import { database } from './db';
import { migrations } from './db-migrations.generated';
import { env } from './env';
import { features } from './features';
import { APP_NAME } from './info';

/**
 * The Drop Studio backend as a DOT composition.
 *
 * Order matters: `log` switches logging on first, `db` publishes the handle,
 * `db-migrations` shapes it (the migrations ship inside the bundle, see
 * `db-migrations.generated.ts`), `mail` and `auth` add sign-in (see
 * `auth/unit.ts`), then each feature boots (seeds, later: queues,
 * schedules). Every hook is a span, which is what the X-ray boot waterfall
 * shows.
 */
export const app = defineApp(APP_NAME, { version: env.APP_VERSION })
  .infra(
    log(() => ({
      ...fromEnv(),
      context: asyncContext(),
      channels: { stdout: stdout() },
      default: { level: 'info', channels: ['stdout'] },
    })),
  )
  .infra(database)
  .infra(dbMigrations<typeof relations>({ migrations }))
  .infra(mailer)
  .infra(authn)
  .features(features);

export type App = typeof app;

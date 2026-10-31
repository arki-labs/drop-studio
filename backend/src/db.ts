import { mkdirSync } from 'node:fs';
import path from 'node:path';

import type { DbServices, PgliteDbDotOptions } from '@arki/db/dot';
import { db } from '@arki/db/dot';
import { defineRelations } from '@arki/db/orm';

import { env } from './env';
import { Product } from './features/catalog/schema';
import { Collection } from './features/studio/schema';
import { xraySqlLogger } from './xray/sql-logger';

/**
 * Drizzle relations for the whole app. Features add their tables here; the
 * relational query API (`db.query.Product…`) is typed from this object.
 */
export const relations = defineRelations({ Product, Collection }, () => ({}));

/**
 * The database handle every repository receives. Phase 1 runs on the PGlite
 * driver only; Postgres joins in Phase 2 together with the per-visitor
 * sandbox design.
 */
export type Database = DbServices<typeof relations, 'pglite'>['db'];

/**
 * Options for the `@arki/db` DOT plugin. Tests get an in-memory instance;
 * everything else persists under `PGLITE_DATA_DIR` so a restart keeps the
 * catalog and `rm -rf .local` resets it.
 *
 * Every query is reported to the X-ray rail through the drizzle logger.
 */
export function dbOptions(): PgliteDbDotOptions<typeof relations> {
  if (env.NODE_ENV === 'test') return { driver: 'pglite', relations, logger: xraySqlLogger, memory: true };
  // Relative paths resolve against the process cwd: `web/.local/db` under the
  // dev server, wherever `node .output/server/index.mjs` runs in production
  // (set an absolute `PGLITE_DATA_DIR` there, outside the build output).
  // PGlite creates its own folder but not the parents, so make sure they exist.
  const dataDir = path.resolve(env.PGLITE_DATA_DIR);
  mkdirSync(path.dirname(dataDir), { recursive: true });
  return { driver: 'pglite', relations, logger: xraySqlLogger, dataDir };
}

/** The `@arki/db` DOT unit. It publishes `db`; a unit that needs it names `database.provides.db`. */
export const database = db(dbOptions());

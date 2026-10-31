import { authIdSources, createAuthTables } from '@arki/auth/pg';
import { pgColumns } from '@arki/db/pg';

import { schema } from '../features/_schema';

/**
 * The four sign-in tables (users, sessions, accounts, verifications) in the
 * app's own Postgres schema. The app makes every id (`usr_…`, `ses_…`).
 * `userForeignKeys` is how another table points at a user.
 */
export const authTables = createAuthTables(pgColumns(schema), { fill: 'app', ids: authIdSources });

export const { User, Session, Account, Verification, userForeignKeys } = authTables;

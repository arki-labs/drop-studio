import { z } from '@arki/contracts';
import { defineEnv } from '@arki/env/core';

/**
 * Backend environment. Validation is lazy: nothing is read until a field is
 * accessed, so importing this module has no side effects.
 *
 * Phase 1 runs on embedded PGlite under `PGLITE_DATA_DIR` only, which is how
 * the demo runs locally and how it resets itself (delete the directory). A
 * Postgres URL joins in Phase 2 with the per-visitor sandbox design.
 */
export const env = defineEnv({
  name: '@drop-studio/backend',
  server: {
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PGLITE_DATA_DIR: z.string().min(1).default('./.local/db'),
    APP_VERSION: z.string().min(1).default('0.0.0'),
  },
  options: {
    skipValidation: process.env.npm_lifecycle_event === 'lint',
  },
});

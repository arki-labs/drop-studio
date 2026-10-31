import { z } from '@arki/contracts';
import { defineEnv } from '@arki/env/core';

import { AI_PROVIDERS } from './ai/providers';

/**
 * Backend environment. Validation is lazy: nothing is read until a field is
 * accessed, so importing this module has no side effects.
 *
 * Phase 1 runs on embedded PGlite under `PGLITE_DATA_DIR` only, which is how
 * the demo runs locally and how it resets itself (delete the directory). A
 * Postgres URL joins in Phase 2 with the per-visitor sandbox design.
 *
 * The AI fields follow the demo bar's AI stance: the provider runs on this
 * server only, never in the browser.
 */
export const env = defineEnv({
  name: '@drop-studio/backend',
  server: {
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PGLITE_DATA_DIR: z.string().min(1).default('./.local/db'),
    APP_VERSION: z.string().min(1).default('0.0.0'),
    /** The address people open the app at. Sign-in accepts requests from this origin only. */
    APP_URL: z.url().default('http://localhost:3400'),
    /** Signs the session cookies. Production refuses to boot without 32+ characters. */
    AUTH_SECRET: z.string().min(1).optional(),
    /**
     * The one header your proxy sets to the client's address (`cf-connecting-ip`
     * behind Cloudflare, `x-real-ip` behind Traefik). Sign-in and sign-up limits
     * count per address. Required in production. Unset (local runs), every
     * caller shares one budget (see `auth/handler.ts`).
     */
    CLIENT_IP_HEADER: z.string().min(1).optional(),
    /** Which model provider the studio calls. Local first: `openai` only when set. */
    LLM_PROVIDER: z.enum(AI_PROVIDERS).default('ollama'),
    /** Model id; defaults per provider (see `ai/providers.ts`). */
    LLM_MODEL: z.string().min(1).optional(),
    OLLAMA_BASE_URL: z.url().default('http://127.0.0.1:11434'),
    OPENAI_API_KEY: z.string().min(1).optional(),
  },
  options: {
    skipValidation: process.env.npm_lifecycle_event === 'lint',
  },
});

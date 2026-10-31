import { createIsomorphicFn } from '@tanstack/react-start';

import { createAuthClient } from '@arki/auth/react';
import { authDefinition } from '@drop-studio/backend/auth/definition';

/**
 * Where `/api/auth` lives. The browser uses its own origin. The server never
 * calls the auth through this client (SSR reads the session with
 * `getSessionFn`), so its value there only has to be a valid URL.
 */
const authOrigin = createIsomorphicFn()
  .server((): string => process.env.APP_URL ?? 'http://localhost:3400')
  .client((): string => window.location.origin);

/** The browser's auth client, built from the backend's definition: sign-up, sign-in, sign-out. */
export const authClient = createAuthClient(authDefinition, { baseURL: authOrigin() });

import { createFileRoute } from '@tanstack/react-router';

import { handleAuthRequest } from '@drop-studio/backend/api';

/** `@arki/auth` serves sign-up, sign-in, sign-out and the session under `/api/auth/*`. */
export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => handleAuthRequest(request),
      POST: ({ request }) => handleAuthRequest(request),
    },
  },
});

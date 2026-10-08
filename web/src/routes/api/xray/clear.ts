import { createFileRoute } from '@tanstack/react-router';

import { getXrayStore, resolveVisitor } from '@drop-studio/backend/xray';

/** Forget this visitor's receipts. Boot spans (system) stay. */
export const Route = createFileRoute('/api/xray/clear')({
  server: {
    handlers: {
      POST: ({ request }) => {
        const { visitorId } = resolveVisitor(request.headers);
        getXrayStore().clear(visitorId);
        return new Response(null, { status: 204 });
      },
    },
  },
});

import { catalogRouter } from './features/catalog/api';
import { studioRouter } from './features/studio/api';

/** The oRPC router the web app mounts at `/api/orpc`. */
export const appRouter = { catalog: catalogRouter, studio: studioRouter };
export type AppRouter = typeof appRouter;

export { handleAuthRequest } from './auth/handler';
export { createRpcContext, getBootedApp } from './core/context';
export type { CreateRpcContextInput, RpcContext } from './core/context';

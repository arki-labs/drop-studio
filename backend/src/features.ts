import { catalog } from './features/catalog/feature';

/**
 * The single feature list. `composeRouter(features)` builds the oRPC router,
 * `composeRepos(features, db)` builds `ctx.repo`, and `plugs(features)` mounts
 * each feature as a DOT plugin so its `boot` runs inside the app lifecycle.
 */
export const features = [catalog] as const;

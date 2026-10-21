import { catalog } from './features/catalog/feature';
import { studio } from './features/studio/feature';

/**
 * The single feature list. `composeRouter(features)` builds the oRPC router,
 * `composeRepos(features, db)` builds `ctx.repo`, and `.features(features)`
 * mounts each feature in the app so its `boot` runs inside the lifecycle.
 */
export const features = [catalog, studio] as const;

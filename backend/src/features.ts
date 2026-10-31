import { catalog } from './features/catalog/feature';
import { studio } from './features/studio/feature';

/**
 * The single feature list. `.features(features)` mounts each feature in the
 * app so its infra (the catalog seed) boots inside the lifecycle.
 */
export const features = [catalog, studio] as const;

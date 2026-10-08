/**
 * Side-effect entry: `import '@drop-studio/backend/xray/register'` as the very
 * first import of the server entry, before anything that could boot the DOT
 * app.
 */
import { startXrayTelemetry } from './telemetry';

startXrayTelemetry();

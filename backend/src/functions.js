/**
 * Optional Firebase Cloud Functions v2 HTTP entrypoint.
 * Wraps the exact same Express app used by Google Cloud Run and local development.
 *
 * To deploy via Firebase Functions v2:
 *   npm install firebase-functions
 *   Export `api` from your Firebase Functions entrypoint.
 */
import { createApp } from './app.js';

const { app } = createApp();

export { app };
export default app;

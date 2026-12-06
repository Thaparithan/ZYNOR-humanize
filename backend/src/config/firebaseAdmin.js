import admin from 'firebase-admin';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let initialized = false;
let firebaseReady = false;

export function initFirebaseAdmin() {
  if (initialized) return { ready: firebaseReady, app: firebaseReady ? admin.app() : null };
  initialized = true;

  if (env.DATA_STORE_MODE === 'memory' && env.isTest) {
    firebaseReady = false;
    return { ready: false, app: null };
  }

  try {
    if (admin.apps.length > 0) {
      firebaseReady = true;
      return { ready: true, app: admin.app() };
    }

    if (env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
      const jsonStr = Buffer.from(env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8');
      const serviceAccount = JSON.parse(jsonStr);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: serviceAccount.project_id || env.FIREBASE_PROJECT_ID,
      });
      firebaseReady = true;
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIRESTORE_EMULATOR_HOST) {
      admin.initializeApp({
        projectId: env.FIREBASE_PROJECT_ID || 'zynor-humanize-local',
      });
      firebaseReady = true;
    } else if (env.FIREBASE_PROJECT_ID && env.FIREBASE_PROJECT_ID !== 'your-project-id') {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: env.FIREBASE_PROJECT_ID,
      });
      firebaseReady = true;
    } else {
      logger.warn('Firebase Admin credentials not configured; running without live Firebase Admin.');
      firebaseReady = false;
    }
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to initialize Firebase Admin SDK');
    if (env.isProduction) {
      throw err;
    }
    firebaseReady = false;
  }

  return { ready: firebaseReady, app: firebaseReady ? admin.app() : null };
}

export function getFirebaseAuth() {
  const { ready } = initFirebaseAdmin();
  return ready ? admin.auth() : null;
}

export function getFirestoreDb() {
  const { ready } = initFirebaseAdmin();
  return ready ? admin.firestore() : null;
}

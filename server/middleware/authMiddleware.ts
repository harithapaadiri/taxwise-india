import fs from 'node:fs';
import path from 'node:path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { NextFunction, Request, Response } from 'express';

export interface AuthenticatedRequest extends Request {
  authUid?: string;
  authEmail?: string;
  authEmailVerified?: boolean;
}

function loadFirebaseProjectId(): string | null {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;

  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    if (
      parsed.projectId &&
      parsed.projectId !== 'remixed-project-id' &&
      parsed.projectId.trim()
    ) {
      return parsed.projectId.trim();
    }
    return null;
  } catch {
    return null;
  }
}

function getAdminAuth() {
  const projectId = loadFirebaseProjectId();
  if (!projectId) {
    throw new Error('Firebase projectId is not configured.');
  }
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

/**
 * Verifies a Firebase ID token from the Authorization: Bearer header.
 * Uses verifyIdToken(token) without revocation check so it requires no IAM roles
 * and works on both Starter Tier and standard user-owned Firebase projects.
 */
export async function requireVerifiedAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authentication required. Please sign in to use AI features.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({
      error: 'Authentication token is missing. Please sign in again.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    if (!decoded.email_verified) {
      res.status(403).json({
        error: 'Please verify your email address before accessing AI features.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    req.authUid = decoded.uid;
    req.authEmail = decoded.email;
    req.authEmailVerified = true;
    next();
  } catch {
    res.status(401).json({
      error: 'Your session has expired or is invalid. Please sign in again.',
      code: 'INVALID_TOKEN',
    });
  }
}

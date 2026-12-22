import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  mapAuthError,
  validateEmailAddress,
  validatePasswordStrength,
} from '../services/authService.ts';

describe('Phase 5: Authentication validation & error handling', () => {
  it('validates email addresses accurately', () => {
    assert.equal(validateEmailAddress('user@example.com'), null);
    assert.ok(validateEmailAddress(''));
    assert.ok(validateEmailAddress('not-an-email'));
    assert.ok(validateEmailAddress('a'.repeat(195) + '@example.com'));
  });

  it('enforces password strength rules (8+ chars, letter + number)', () => {
    assert.equal(validatePasswordStrength('SecureTax2026'), null);
    assert.ok(validatePasswordStrength(''));
    assert.ok(validatePasswordStrength('short1'));
    assert.ok(validatePasswordStrength('onlyletters'));
    assert.ok(validatePasswordStrength('12345678'));
  });

  it('maps Firebase Auth error codes to clear user-facing messages', () => {
    assert.match(
      mapAuthError({ code: 'auth/invalid-credential' }),
      /Incorrect email address or password/i
    );
    assert.match(
      mapAuthError({ code: 'auth/email-already-in-use' }),
      /already exists/i
    );
    assert.match(
      mapAuthError({ code: 'auth/network-request-failed' }),
      /Network error/i
    );
    assert.match(
      mapAuthError({ code: 'auth/operation-not-allowed' }),
      /Firebase Console/i
    );
  });
});

describe('Phase 5: Security rules, blueprint, and backend protection verification', () => {
  it('includes all 6 required collections in firestore.rules with default-deny catch-all', () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    assert.match(rules, /rules_version = '2';/);
    assert.match(rules, /allow read, write: if false;/);
    for (const col of [
      'users',
      'incomeDetails',
      'deductions',
      'taxCalculations',
      'taxReports',
      'aiConversations',
    ]) {
      assert.ok(
        rules.includes(`match /${col}/`),
        `Missing match block for collection: ${col}`
      );
    }
    // Users collection must deny listing to avoid enumeration
    assert.match(rules, /match \/users\/\{userId\}[\s\S]*allow list: if false;/);
    // History and reports must be immutable after creation
    assert.match(rules, /match \/taxCalculations\/\{calculationId\}[\s\S]*allow update: if false;/);
    assert.match(rules, /match \/taxReports\/\{reportId\}[\s\S]*allow update: if false;/);
    // Email verification must be enforced
    assert.ok(rules.includes('email_verified == true'));
  });

  it('keeps firebase-blueprint.json synchronized with all 6 collections', () => {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'firebase-blueprint.json'),
      'utf8'
    );
    const bp = JSON.parse(raw) as { firestore?: Record<string, unknown> };
    const paths = Object.keys(bp.firestore ?? {});
    for (const expected of [
      '/users/{userId}',
      '/incomeDetails/{docId}',
      '/deductions/{docId}',
      '/taxCalculations/{calculationId}',
      '/taxReports/{reportId}',
      '/aiConversations/{conversationId}',
    ]) {
      assert.ok(paths.includes(expected), `Blueprint missing path ${expected}`);
    }
  });

  it('protects all POST /api/ai/* routes with requireVerifiedAuth middleware', () => {
    const routeCode = fs.readFileSync(
      path.resolve(process.cwd(), 'server/routes/aiRoutes.ts'),
      'utf8'
    );
    assert.ok(routeCode.includes('requireVerifiedAuth'));
    for (const endpoint of ['/chat', '/recommendations', '/explain-tax', '/tax-summary']) {
      const pattern = new RegExp(`router\\.post\\('${endpoint}',\\s*requireVerifiedAuth`);
      assert.ok(
        pattern.test(routeCode),
        `Route POST ${endpoint} must enforce requireVerifiedAuth`
      );
    }
  });

  it('ensures Dockerfile and .gitignore exclude secret env files and service account keys', () => {
    const gitignore = fs.readFileSync(path.resolve(process.cwd(), '.gitignore'), 'utf8');
    const dockerignore = fs.readFileSync(path.resolve(process.cwd(), '.dockerignore'), 'utf8');
    assert.ok(gitignore.includes('.env*'));
    assert.ok(gitignore.includes('*serviceAccount*.json'));
    assert.ok(dockerignore.includes('.env'));
    assert.ok(dockerignore.includes('*serviceAccount*.json'));
  });
});

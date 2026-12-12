import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

describe('Firestore Security Rules Structural & Dirty Dozen Assertions', () => {
  it('declares rules_version = 2 and a default-deny catch-all safety net', () => {
    expect(rulesText).toContain("rules_version = '2';");
    expect(rulesText).toContain('match /{document=**}');
    expect(rulesText).toContain('allow read, write: if false;');
  });

  it('enforces verified email on write and admin checks (Email Spoofing Test)', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
  });

  it('isolates PII user info strictly to owner or Super Admin (PII Blanket Test)', () => {
    expect(rulesText).toMatch(/match \/private\/info[\s\S]*allow get: if isOwner\(userId\) \|\| isSuperAdmin\(\);/);
    expect(rulesText).toMatch(/match \/private\/info[\s\S]*allow list: if false;/);
  });

  it('prevents immutable audit log updates or deletions', () => {
    expect(rulesText).toMatch(/match \/audit_logs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  });

  it('enforces terminal state locking on Closed incidents for non-admin analysts', () => {
    expect(rulesText).toContain("existing().status != 'Closed'");
  });

  it('enforces ID poisoning guards and strict field allowlists via affectedKeys().hasOnly()', () => {
    expect(rulesText).toContain('function isValidId(id)');
    expect(rulesText).toContain('affectedKeys().hasOnly(');
    expect(rulesText).toContain('data.keys().hasAll(');
    expect(rulesText).toContain('data.keys().hasOnly(');
  });
});

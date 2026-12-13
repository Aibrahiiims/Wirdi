import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Firestore Security Rules & User Isolation', () => {
  const rulesPath = resolve(__dirname, '../../firestore.rules');
  const rules = readFileSync(rulesPath, 'utf-8');

  it('denies default root access and enforces isOwner(userId)', () => {
    expect(rules).toContain('allow read, write: if false;');
    expect(rules).toContain('request.auth != null && request.auth.uid == userId');
    expect(rules).toContain('match /users/{userId}');
  });

  it('enforces single-increment delta == 1 and immutability on events', () => {
    expect(rules).toContain('request.resource.data.delta == 1');
    expect(rules).toContain('allow update: if false;');
  });
});

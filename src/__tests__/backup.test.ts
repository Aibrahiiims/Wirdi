import { describe, expect, it } from 'vitest';
import { createBackupPayload, validateBackupJson } from '../utils/backup';
import { DEFAULT_SETTINGS } from '../constants/defaults';

describe('Backup Export & Validation', () => {
  it('validates a well-formed Wirdi backup payload', () => {
    const payload = createBackupPayload({
      uid: 'user-123',
      settings: DEFAULT_SETTINGS,
      categories: [],
      items: [
        {
          id: 'itm-1',
          type: 'dhikr',
          text: 'الحمد لله',
          categoryId: 'cat-tahmid',
          currentCount: 10,
          goal: 33,
          source: '',
          sourceType: 'hadith_authentic',
          notes: '',
          isFavorite: true,
          order: 1,
          lastUsedAt: null,
          createdAt: 1000,
          updatedAt: 1000
        }
      ],
      wirds: [],
      sessions: [],
      events: [],
      dailySummaries: []
    });

    const result = validateBackupJson(JSON.stringify(payload));
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.payload.items).toHaveLength(1);
    }
  });

  it('rejects invalid JSON or wrong schema', () => {
    expect(validateBackupJson('{bad json').valid).toBe(false);
    expect(validateBackupJson(JSON.stringify({ appName: 'Other', schemaVersion: 1 })).valid).toBe(false);
    expect(
      validateBackupJson(
        JSON.stringify({
          appName: 'Wirdi',
          schemaVersion: 1,
          settings: {},
          categories: [],
          items: [{ id: '1', type: 'dhikr', text: 'test', currentCount: -5 }],
          wirds: [],
          sessions: [],
          events: [],
          dailySummaries: []
        })
      ).valid
    ).toBe(false);
  });
});

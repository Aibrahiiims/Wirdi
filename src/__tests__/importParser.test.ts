import { describe, expect, it } from 'vitest';
import {
  detectDuplicates,
  parseCsvImport,
  parseJsonImport,
  parsePlainTextImport
} from '../utils/importParser';
import type { LibraryItem } from '../types/models';

describe('Import Parser & Duplicate Detection', () => {
  it('parses Google Keep Takeout JSON notes and checklists without altering Arabic text', () => {
    const keepJson = JSON.stringify([
      {
        title: 'دعاء محفوظ',
        textContent: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ',
        isTrashed: false
      },
      {
        title: 'قائمة أذكار',
        listContent: [
          { text: 'سبحان الله', isChecked: false },
          { text: 'الحمد لله', isChecked: true }
        ],
        isTrashed: false
      },
      {
        title: 'محذوفة',
        textContent: 'لا يجب استيرادها',
        isTrashed: true
      }
    ]);

    const res = parseJsonImport(keepJson, 'dua');
    expect(res.error).toBeUndefined();
    expect(res.items).toHaveLength(2);
    expect(res.items[0].text).toBe('اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ');
    expect(res.items[1].type).toBe('list');
    expect(res.items[1].checklist).toHaveLength(2);
  });

  it('parses plain text blocks and CSV rows and detects duplicates', () => {
    const parsed = parsePlainTextImport('سبحان الله\n\nالحمد لله', 'dhikr');
    expect(parsed).toHaveLength(2);

    const csvParsed = parseCsvImport('النص,العنوان,المصدر\nأستغفر الله,استغفار,صحيح', 'dhikr');
    expect(csvParsed).toHaveLength(1);
    expect(csvParsed[0].title).toBe('استغفار');

    const existing: LibraryItem[] = [
      {
        id: '1',
        type: 'dhikr',
        text: 'سُبْحَانَ اللَّهِ',
        categoryId: 'cat-tasbih',
        currentCount: 0,
        goal: null,
        source: '',
        sourceType: 'personal',
        notes: '',
        isFavorite: false,
        order: 1,
        lastUsedAt: null,
        createdAt: 1,
        updatedAt: 1
      }
    ];

    const withDups = detectDuplicates(parsed, existing);
    expect(withDups[0].isDuplicate).toBe(true);
    expect(withDups[1].isDuplicate).toBe(false);
  });
});

import type { ChecklistEntry, ItemType, LibraryItem, SourceType } from '../types/models';
import { generateUniqueId } from './counterEngine';

export interface ParsedImportCandidate {
  tempId: string;
  title?: string;
  text: string;
  type: ItemType;
  checklist?: ChecklistEntry[];
  source: string;
  sourceType: SourceType;
  isDuplicate: boolean;
  duplicateOfId?: string;
}

function normalizeForDupCheck(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '') // إزالة التشكيل للمقارنة فقط دون تعديل النص الأصلي
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectDuplicates(
  candidates: Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[],
  existingItems: LibraryItem[]
): ParsedImportCandidate[] {
  const existingMap = new Map<string, string>();
  for (const item of existingItems) {
    if (!item.deletedAt) {
      existingMap.set(normalizeForDupCheck(item.text), item.id);
    }
  }

  return candidates.map((c) => {
    const norm = normalizeForDupCheck(c.text);
    const matchId = existingMap.get(norm);
    return {
      ...c,
      isDuplicate: Boolean(matchId),
      duplicateOfId: matchId
    };
  });
}

/**
 * تحليل نص ملصوق أو ملف TXT:
 * - يدعم الفقرات المفصولة بسطر فارغ أو علامات القوائم (- [ ] / [x] / *)
 * - لا يغيّر النص العربي الأصلي أبدًا
 */
export function parsePlainTextImport(
  rawText: string,
  defaultType: ItemType
): Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[] {
  const normalizedLines = rawText.replace(/\r\n/g, '\n');

  // إذا كان النص يحتوي على قوائم مربعات اختيار (- [ ] أو [x])
  const lines = normalizedLines.split('\n').map((l) => l.trimEnd());
  const checklistLines = lines.filter((l) => /^([-*]?\s*\[[ xX✓✔]?\])\s+/.test(l.trim()));

  if (checklistLines.length >= 2 && defaultType === 'list') {
    const checklist: ChecklistEntry[] = checklistLines.map((l) => {
      const checked = /\[[xX✓✔]\]/.test(l);
      const cleanText = l.trim().replace(/^([-*]?\s*\[[ xX✓✔]?\])\s+/, '');
      return { id: generateUniqueId('chk'), text: cleanText, checked };
    });
    return [
      {
        tempId: generateUniqueId('imp'),
        title: 'قائمة مستوردة',
        text: checklist.map((c) => c.text).join('\n'),
        type: 'list',
        checklist,
        source: 'استيراد يدوي',
        sourceType: defaultType === 'list' ? 'note' : 'personal'
      }
    ];
  }

  // تقسيم حسب الأسطر الفارغة (يحافظ على النصوص الطويلة متعددة الأسطر كعنصر واحد)
  const blocks = normalizedLines
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block) => ({
    tempId: generateUniqueId('imp'),
    text: block,
    type: defaultType,
    source: '',
    sourceType: defaultType === 'note' || defaultType === 'list' ? 'note' : 'personal'
  }));
}

/**
 * تحليل CSV بسيط (يدعم عمود نص، عنوان اختياري، مصدر اختياري)
 */
export function parseCsvImport(
  rawCsv: string,
  defaultType: ItemType
): Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[] {
  const rows = rawCsv
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

  if (rows.length === 0) return [];

  const splitCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const firstCols = splitCsvLine(rows[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCols.some((c) => ['text', 'title', 'content', 'النص', 'العنوان'].includes(c));
  const dataRows = hasHeader ? rows.slice(1) : rows;

  return dataRows
    .map((row) => {
      const cols = splitCsvLine(row);
      const text = cols[0] ?? '';
      if (!text) return null;
      return {
        tempId: generateUniqueId('imp'),
        text,
        title: cols[1] || undefined,
        source: cols[2] || '',
        type: defaultType,
        sourceType: (defaultType === 'note' || defaultType === 'list' ? 'note' : 'personal') as SourceType
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

/**
 * تحليل ملفات JSON (يدعم Google Takeout Keep JSON أو مصفوفة نصوص/كائنات عامة)
 */
export function parseJsonImport(
  rawJson: string,
  defaultType: ItemType
): { items: Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[]; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { items: [], error: 'ملف JSON غير صالح.' };
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  const results: Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[] = [];

  for (const entry of list) {
    if (typeof entry === 'string' && entry.trim()) {
      results.push({
        tempId: generateUniqueId('imp'),
        text: entry.trim(),
        type: defaultType,
        source: '',
        sourceType: defaultType === 'note' ? 'note' : 'personal'
      });
      continue;
    }

    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;

    // تجاهل الملاحظات المحذوفة في Google Keep Takeout
    if (obj.isTrashed === true) continue;

    // صيغة Google Keep Takeout: listContent (قائمة مربعات اختيار)
    if (Array.isArray(obj.listContent) && obj.listContent.length > 0) {
      const checklist: ChecklistEntry[] = obj.listContent
        .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
        .map((c) => ({
          id: generateUniqueId('chk'),
          text: String(c.text ?? ''),
          checked: Boolean(c.isChecked)
        }))
        .filter((c) => c.text.trim().length > 0);

      if (checklist.length > 0) {
        results.push({
          tempId: generateUniqueId('imp'),
          title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined,
          text: checklist.map((c) => c.text).join('\n'),
          type: 'list',
          checklist,
          source: 'Google Keep Takeout',
          sourceType: 'note'
        });
      }
      continue;
    }

    // صيغة Google Keep Takeout (textContent) أو كائن عام (text / content)
    const rawText =
      typeof obj.textContent === 'string'
        ? obj.textContent
        : typeof obj.text === 'string'
          ? obj.text
          : typeof obj.content === 'string'
            ? obj.content
            : '';

    if (rawText.trim()) {
      results.push({
        tempId: generateUniqueId('imp'),
        title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined,
        text: rawText.trim(),
        type: defaultType,
        source: typeof obj.source === 'string' ? obj.source : 'استيراد JSON',
        sourceType: defaultType === 'note' || defaultType === 'list' ? 'note' : 'personal'
      });
    }
  }

  return { items: results };
}

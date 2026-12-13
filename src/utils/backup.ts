import type {
  Category,
  CountEvent,
  DailySummary,
  DhikrSession,
  Folder,
  LibraryItem,
  ReadingLogEntry,
  Reminder,
  UserSettings,
  Wird,
  WirdiBackupPayload
} from '../types/models';

export function createBackupPayload(params: {
  uid: string;
  settings: UserSettings;
  categories: Category[];
  folders?: Folder[];
  items: LibraryItem[];
  wirds: Wird[];
  sessions: DhikrSession[];
  events: CountEvent[];
  dailySummaries: DailySummary[];
  readingLogs?: ReadingLogEntry[];
  reminders?: Reminder[];
}): WirdiBackupPayload {
  return {
    schemaVersion: 1,
    appName: 'Wirdi',
    exportedAt: Date.now(),
    uid: params.uid,
    settings: params.settings,
    categories: params.categories,
    folders: params.folders ?? [],
    items: params.items,
    wirds: params.wirds,
    sessions: params.sessions,
    events: params.events,
    dailySummaries: params.dailySummaries,
    readingLogs: params.readingLogs ?? [],
    reminders: params.reminders ?? []
  };
}

export type BackupValidationResult =
  | { valid: true; payload: WirdiBackupPayload }
  | { valid: false; error: string };

export function validateBackupJson(rawText: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'الملف ليس بصيغة JSON صالحة.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'بنية ملف النسخة الاحتياطية غير صالحة.' };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.appName !== 'Wirdi' || obj.schemaVersion !== 1) {
    return { valid: false, error: 'هذا الملف لا يطابق صيغة نسخ وِردي الاحتياطية المدعومة (الإصدار 1).' };
  }

  const requiredArrays = ['categories', 'items', 'wirds', 'sessions', 'events', 'dailySummaries'] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      return { valid: false, error: `الحقل المطلوب "${key}" مفقود أو غير صالح.` };
    }
  }

  if (!obj.settings || typeof obj.settings !== 'object') {
    return { valid: false, error: 'إعدادات المستخدم مفقودة في ملف النسخة الاحتياطية.' };
  }

  for (const item of obj.items as unknown[]) {
    if (!item || typeof item !== 'object') {
      return { valid: false, error: 'يوجد عنصر غير صالح داخل قائمة المكتبة.' };
    }
    const i = item as Record<string, unknown>;
    if (
      typeof i.id !== 'string' ||
      typeof i.text !== 'string' ||
      !['dhikr', 'dua', 'note', 'list'].includes(String(i.type))
    ) {
      return { valid: false, error: 'أحد العناصر يفتقد المعرّف أو النص أو النوع الصحيح.' };
    }
    if (typeof i.currentCount !== 'number' || i.currentCount < 0) {
      return { valid: false, error: 'قيمة العداد في أحد العناصر غير صالحة.' };
    }
  }

  return { valid: true, payload: obj as unknown as WirdiBackupPayload };
}

export type ItemType = 'dhikr' | 'dua' | 'note' | 'list';

export type SourceType =
  | 'quran'
  | 'hadith_authentic'
  | 'dua_quran'
  | 'dua_nabawi'
  | 'athar'
  | 'personal'
  | 'note';

export type ThemeMode = 'light' | 'dark' | 'system';

export type FontSizeOption = 'sm' | 'md' | 'lg' | 'xl';

export type ReadingViewMode = 'sequential' | 'full_list' | 'single';

export type AppTab =
  | 'dashboard'
  | 'wirds'
  | 'adhkar'
  | 'duas'
  | 'library'
  | 'history'
  | 'settings';

export type SyncState = 'synced' | 'syncing' | 'offline' | 'error';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: number;
  lastLoginAt: number;
}

export interface UserSettings {
  theme: ThemeMode;
  fontSize: FontSizeOption;
  readingLineHeight: number; // 1.6 - 2.4
  vibrationEnabled: boolean;
  sessionGapMinutes: number;
  showGoalsOnDashboard: boolean;
  hiddenCategoryIds: string[];
  updatedAt: number;
}

export interface Category {
  id: string;
  name: string;
  type: ItemType;
  color: string;
  order: number;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  description: string;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChecklistEntry {
  id: string;
  text: string;
  checked: boolean;
}

export interface LibraryItem {
  id: string;
  type: ItemType;
  title?: string;
  text: string;
  checklist?: ChecklistEntry[];
  categoryId: string;
  folderId?: string | null;
  currentCount: number;
  goal: number | null;
  source: string;
  sourceType: SourceType;
  authenticityGrade?: string;
  notes: string;
  isFavorite: boolean;
  isPinned?: boolean;
  enableCounter?: boolean;
  deletedAt?: number | null; // سلة المحذوفات الداخلية
  order: number;
  lastUsedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface Wird {
  id: string;
  title: string;
  description: string;
  itemIds: string[];
  goal: number | null;
  preferredTime?: string; // مثال: "06:00"
  lastSessionAt: number | null;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface ReadingProgress {
  id: string; // e.g., "cat:cat-sabah" or "wird:wrd_1" or "global:last"
  contextType: 'category' | 'wird' | 'folder' | 'single';
  contextId: string;
  contextTitle: string;
  itemIds: string[];
  currentIndex: number;
  currentItemId: string;
  currentItemTextSnapshot: string;
  mode: ReadingViewMode;
  updatedAt: number;
}

export interface ReadingLogEntry {
  id: string;
  contextTitle: string;
  itemId: string;
  itemTextSnapshot: string;
  dateKey: string;
  timestamp: number;
}

export interface Reminder {
  id: string;
  title: string;
  time: string; // HH:mm
  daysOfWeek: number[]; // 0=Sunday .. 6=Saturday
  enabled: boolean;
  targetType: 'category' | 'wird' | 'general';
  targetId?: string;
  lastTriggeredDateKey?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CountEvent {
  id: string;
  itemId: string;
  itemTextSnapshot: string;
  itemTypeSnapshot: ItemType;
  categoryNameSnapshot: string;
  wirdId: string | null;
  wirdTitleSnapshot: string | null;
  delta: 1;
  timestamp: number;
  dateKey: string;
  sessionId: string;
}

export interface DhikrSession {
  id: string;
  itemId: string;
  itemTextSnapshot: string;
  itemTypeSnapshot: ItemType;
  wirdId: string | null;
  wirdTitleSnapshot: string | null;
  dateKey: string;
  startTime: number;
  lastEventTime: number;
  count: number;
  durationMs: number;
}

export interface DailyItemBreakdown {
  itemId: string;
  textSnapshot: string;
  count: number;
  goalSnapshot: number | null;
}

export interface DailySummary {
  dateKey: string;
  totalCount: number;
  sessionsCount: number;
  uniqueItemIds: string[];
  itemBreakdown: Record<string, DailyItemBreakdown>;
  completedGoals: string[];
  incompleteGoals: string[];
  updatedAt: number;
}

export interface WirdiBackupPayload {
  schemaVersion: 1;
  appName: 'Wirdi';
  exportedAt: number;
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
}

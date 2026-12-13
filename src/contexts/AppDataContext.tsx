import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS } from '../constants/defaults';
import {
  commitCountTapBatch,
  deleteCategory,
  deleteFolder,
  deleteItemPermanently,
  deleteReminder,
  deleteWird,
  fetchAllEventsForExport,
  importBackupToFirestore,
  saveCategory,
  saveFolder,
  saveItem,
  saveItemsBatch,
  saveReadingLog,
  saveReadingProgress,
  saveReminder,
  saveSettings,
  saveWird,
  subscribeCategories,
  subscribeDailySummaries,
  subscribeFolders,
  subscribeItems,
  subscribeReadingLogs,
  subscribeReadingProgress,
  subscribeReminders,
  subscribeSessions,
  subscribeSettings,
  subscribeWirds
} from '../services/firestoreService';
import type {
  Category,
  DailySummary,
  DhikrSession,
  Folder,
  LibraryItem,
  ReadingLogEntry,
  ReadingProgress,
  Reminder,
  SyncState,
  UserSettings,
  Wird,
  WirdiBackupPayload
} from '../types/models';
import { createBackupPayload } from '../utils/backup';
import { generateUniqueId, recordSingleTap, resetItemCountOnly } from '../utils/counterEngine';
import { getLocalDateKey } from '../utils/date';
import { useAuth } from './AuthContext';

interface AppDataContextValue {
  settings: UserSettings;
  categories: Category[];
  folders: Folder[];
  items: LibraryItem[]; // العناصر النشطة (غير المحذوفة)
  trashedItems: LibraryItem[]; // سلة المحذوفات الداخلية
  wirds: Wird[];
  sessions: DhikrSession[];
  dailySummaries: DailySummary[];
  readingProgressList: ReadingProgress[];
  readingLogs: ReadingLogEntry[];
  reminders: Reminder[];
  loadingData: boolean;
  dataError: string | null;
  isOnline: boolean;
  syncState: SyncState;
  todaySummary: DailySummary | null;
  tapItem: (item: LibraryItem, wird?: Wird | null) => Promise<void>;
  resetItemCounter: (item: LibraryItem) => Promise<void>;
  resetWirdCounters: (wird: Wird) => Promise<void>;
  upsertItem: (item: LibraryItem) => Promise<void>;
  importLibraryItems: (newItems: LibraryItem[]) => Promise<void>;
  duplicateItem: (item: LibraryItem) => Promise<void>;
  softDeleteItem: (item: LibraryItem) => Promise<void>;
  restoreItem: (item: LibraryItem) => Promise<void>;
  removeItemPermanently: (itemId: string) => Promise<void>;
  moveItemOrder: (itemId: string, direction: 'up' | 'down', filteredIds: string[]) => Promise<void>;
  upsertCategory: (category: Category) => Promise<void>;
  removeCategory: (categoryId: string) => Promise<void>;
  upsertFolder: (folder: Folder) => Promise<void>;
  removeFolder: (folderId: string) => Promise<void>;
  upsertWird: (wird: Wird) => Promise<void>;
  duplicateWird: (wird: Wird) => Promise<void>;
  removeWird: (wirdId: string) => Promise<void>;
  saveReadingState: (progress: ReadingProgress) => Promise<void>;
  logReadingEvent: (contextTitle: string, item: LibraryItem) => Promise<void>;
  upsertReminder: (reminder: Reminder) => Promise<void>;
  removeReminder: (reminderId: string) => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  exportBackup: () => Promise<WirdiBackupPayload>;
  importBackup: (
    payload: WirdiBackupPayload,
    mode: 'merge_preserve_history' | 'replace_library_keep_history'
  ) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [rawItems, setRawItems] = useState<LibraryItem[]>([]);
  const [wirds, setWirds] = useState<Wird[]>([]);
  const [sessions, setSessions] = useState<DhikrSession[]>([]);
  const [dailySummaries, setDailySummaries] = useState<DailySummary[]>([]);
  const [readingProgressList, setReadingProgressList] = useState<ReadingProgress[]>([]);
  const [readingLogs, setReadingLogs] = useState<ReadingLogEntry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.setAttribute('data-theme', isDark ? 'dark' : 'light');
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', isDark ? '#0b1410' : '#14532d');
      }
    };

    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', settings.fontSize);
  }, [settings.fontSize]);

  useEffect(() => {
    if (!user) {
      setCategories([]);
      setFolders([]);
      setRawItems([]);
      setWirds([]);
      setSessions([]);
      setDailySummaries([]);
      setReadingProgressList([]);
      setReadingLogs([]);
      setReminders([]);
      setSettings(DEFAULT_SETTINGS);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    setDataError(null);
    const loadedFlags = {
      settings: false,
      categories: false,
      items: false,
      wirds: false
    };

    const checkAllLoaded = () => {
      if (Object.values(loadedFlags).every(Boolean)) {
        setLoadingData(false);
      }
    };

    const handleError = (err: Error) => {
      console.error('Firestore subscription error:', err);
      setDataError('حدث خطأ أثناء مزامنة البيانات. تأكد من اتصالك وصلاحيات Firestore.');
      setLoadingData(false);
    };

    const unsubs = [
      subscribeSettings(
        user.uid,
        (data, meta) => {
          setSettings(data);
          setHasPendingWrites(meta.hasPendingWrites);
          loadedFlags.settings = true;
          checkAllLoaded();
        },
        handleError
      ),
      subscribeCategories(
        user.uid,
        (data, meta) => {
          setCategories(data);
          setHasPendingWrites(meta.hasPendingWrites);
          loadedFlags.categories = true;
          checkAllLoaded();
        },
        handleError
      ),
      subscribeFolders(user.uid, (data) => setFolders(data), handleError),
      subscribeItems(
        user.uid,
        (data, meta) => {
          setRawItems(data);
          setHasPendingWrites(meta.hasPendingWrites);
          loadedFlags.items = true;
          checkAllLoaded();
        },
        handleError
      ),
      subscribeWirds(
        user.uid,
        (data, meta) => {
          setWirds(data);
          setHasPendingWrites(meta.hasPendingWrites);
          loadedFlags.wirds = true;
          checkAllLoaded();
        },
        handleError
      ),
      subscribeSessions(user.uid, (data) => setSessions(data), handleError),
      subscribeDailySummaries(user.uid, (data) => setDailySummaries(data), handleError),
      subscribeReadingProgress(user.uid, (data) => setReadingProgressList(data), handleError),
      subscribeReadingLogs(user.uid, (data) => setReadingLogs(data), handleError),
      subscribeReminders(user.uid, (data) => setReminders(data), handleError)
    ];

    const fallbackTimer = window.setTimeout(() => setLoadingData(false), 3000);

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubs.forEach((u) => u());
    };
  }, [user]);

  // فحص التذكيرات أثناء فتح التطبيق وإرسال إشعار متصفح/PWA عند المطابقة
  useEffect(() => {
    if (!user || reminders.length === 0) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const checkReminders = () => {
      const now = new Date();
      const dateKey = getLocalDateKey(now.getTime());
      const dayOfWeek = now.getDay();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      for (const rem of reminders) {
        if (!rem.enabled) continue;
        if (rem.lastTriggeredDateKey === dateKey) continue;
        if (!rem.daysOfWeek.includes(dayOfWeek)) continue;
        if (rem.time === hhmm) {
          try {
            new Notification('تذكير من وِردي', {
              body: rem.title,
              icon: '/icons/icon-192.png',
              dir: 'rtl',
              lang: 'ar'
            });
            saveReminder(user.uid, {
              ...rem,
              lastTriggeredDateKey: dateKey,
              updatedAt: Date.now()
            }).catch(() => {});
          } catch {
            // Ignore notification errors in restricted contexts
          }
        }
      }
    };

    const interval = window.setInterval(checkReminders, 30000);
    checkReminders();
    return () => window.clearInterval(interval);
  }, [user, reminders]);

  const items = useMemo(() => rawItems.filter((i) => !i.deletedAt), [rawItems]);
  const trashedItems = useMemo(() => rawItems.filter((i) => Boolean(i.deletedAt)), [rawItems]);

  const syncState: SyncState = useMemo(() => {
    if (dataError) return 'error';
    if (!isOnline) return 'offline';
    if (hasPendingWrites) return 'syncing';
    return 'synced';
  }, [dataError, isOnline, hasPendingWrites]);

  const todayKey = getLocalDateKey();
  const todaySummary = useMemo(
    () => dailySummaries.find((s) => s.dateKey === todayKey) ?? null,
    [dailySummaries, todayKey]
  );

  const tapItem = useCallback(
    async (item: LibraryItem, wird?: Wird | null) => {
      if (!user) return;
      const category = categories.find((c) => c.id === item.categoryId);
      const currentSummary = dailySummaries.find((s) => s.dateKey === getLocalDateKey()) ?? null;

      const result = recordSingleTap({
        item,
        categoryName: category?.name ?? 'عام',
        wird: wird ?? null,
        existingSessions: sessions,
        existingDailySummary: currentSummary,
        sessionGapMinutes: settings.sessionGapMinutes,
        eventId: generateUniqueId('evt')
      });

      if (settings.vibrationEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(14);
        } catch {
          // Ignore unsupported vibration
        }
      }

      await commitCountTapBatch(user.uid, {
        updatedItem: result.updatedItem,
        event: result.event,
        session: result.session,
        dailySummary: result.dailySummary,
        wird: wird ?? null
      });
    },
    [user, categories, dailySummaries, sessions, settings.sessionGapMinutes, settings.vibrationEnabled]
  );

  const resetItemCounter = useCallback(
    async (item: LibraryItem) => {
      if (!user) return;
      await saveItem(user.uid, resetItemCountOnly(item));
    },
    [user]
  );

  const resetWirdCounters = useCallback(
    async (wird: Wird) => {
      if (!user) return;
      const wirdItems = items.filter((i) => wird.itemIds.includes(i.id));
      const resetList = wirdItems.map((i) => resetItemCountOnly(i));
      if (resetList.length > 0) {
        await saveItemsBatch(user.uid, resetList);
      }
    },
    [user, items]
  );

  const upsertItem = useCallback(
    async (item: LibraryItem) => {
      if (!user) return;
      await saveItem(user.uid, item);
    },
    [user]
  );

  const importLibraryItems = useCallback(
    async (newItems: LibraryItem[]) => {
      if (!user || newItems.length === 0) return;
      await saveItemsBatch(user.uid, newItems);
    },
    [user]
  );

  const duplicateItem = useCallback(
    async (item: LibraryItem) => {
      if (!user) return;
      const now = Date.now();
      await saveItem(user.uid, {
        ...item,
        id: generateUniqueId('itm'),
        title: item.title ? `${item.title} (نسخة)` : undefined,
        currentCount: 0,
        order: items.length + 1,
        createdAt: now,
        updatedAt: now
      });
    },
    [user, items.length]
  );

  const softDeleteItem = useCallback(
    async (item: LibraryItem) => {
      if (!user) return;
      await saveItem(user.uid, { ...item, deletedAt: Date.now(), updatedAt: Date.now() });
    },
    [user]
  );

  const restoreItem = useCallback(
    async (item: LibraryItem) => {
      if (!user) return;
      await saveItem(user.uid, { ...item, deletedAt: null, updatedAt: Date.now() });
    },
    [user]
  );

  const removeItemPermanently = useCallback(
    async (itemId: string) => {
      if (!user) return;
      await deleteItemPermanently(user.uid, itemId);
    },
    [user]
  );

  const moveItemOrder = useCallback(
    async (itemId: string, direction: 'up' | 'down', filteredIds: string[]) => {
      if (!user) return;
      const idx = filteredIds.indexOf(itemId);
      if (idx === -1) return;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= filteredIds.length) return;

      const currentItem = items.find((i) => i.id === filteredIds[idx]);
      const targetItem = items.find((i) => i.id === filteredIds[swapIdx]);
      if (!currentItem || !targetItem) return;

      const now = Date.now();
      await saveItemsBatch(user.uid, [
        { ...currentItem, order: targetItem.order, updatedAt: now },
        { ...targetItem, order: currentItem.order, updatedAt: now }
      ]);
    },
    [user, items]
  );

  const upsertCategory = useCallback(
    async (category: Category) => {
      if (!user) return;
      await saveCategory(user.uid, category);
    },
    [user]
  );

  const removeCategory = useCallback(
    async (categoryId: string) => {
      if (!user) return;
      await deleteCategory(user.uid, categoryId);
    },
    [user]
  );

  const upsertFolder = useCallback(
    async (folder: Folder) => {
      if (!user) return;
      await saveFolder(user.uid, folder);
    },
    [user]
  );

  const removeFolder = useCallback(
    async (folderId: string) => {
      if (!user) return;
      await deleteFolder(user.uid, folderId);
    },
    [user]
  );

  const upsertWird = useCallback(
    async (wird: Wird) => {
      if (!user) return;
      await saveWird(user.uid, wird);
    },
    [user]
  );

  const duplicateWird = useCallback(
    async (wird: Wird) => {
      if (!user) return;
      const now = Date.now();
      await saveWird(user.uid, {
        ...wird,
        id: generateUniqueId('wrd'),
        title: `${wird.title} (نسخة)`,
        lastSessionAt: null,
        order: wirds.length + 1,
        createdAt: now,
        updatedAt: now
      });
    },
    [user, wirds.length]
  );

  const removeWird = useCallback(
    async (wirdId: string) => {
      if (!user) return;
      await deleteWird(user.uid, wirdId);
    },
    [user]
  );

  const saveReadingState = useCallback(
    async (progress: ReadingProgress) => {
      if (!user) return;
      await saveReadingProgress(user.uid, progress);
    },
    [user]
  );

  const logReadingEvent = useCallback(
    async (contextTitle: string, item: LibraryItem) => {
      if (!user) return;
      const now = Date.now();
      await saveReadingLog(user.uid, {
        id: generateUniqueId('rlog'),
        contextTitle,
        itemId: item.id,
        itemTextSnapshot: item.text,
        dateKey: getLocalDateKey(now),
        timestamp: now
      });
    },
    [user]
  );

  const upsertReminder = useCallback(
    async (reminder: Reminder) => {
      if (!user) return;
      await saveReminder(user.uid, reminder);
    },
    [user]
  );

  const removeReminder = useCallback(
    async (reminderId: string) => {
      if (!user) return;
      await deleteReminder(user.uid, reminderId);
    },
    [user]
  );

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      if (!user) return;
      await saveSettings(user.uid, {
        ...settings,
        ...partial,
        updatedAt: Date.now()
      });
    },
    [user, settings]
  );

  const exportBackup = useCallback(async (): Promise<WirdiBackupPayload> => {
    if (!user) throw new Error('يجب تسجيل الدخول لتصدير النسخة الاحتياطية.');
    const events = await fetchAllEventsForExport(user.uid);
    return createBackupPayload({
      uid: user.uid,
      settings,
      categories,
      folders,
      items: rawItems,
      wirds,
      sessions,
      events,
      dailySummaries,
      readingLogs,
      reminders
    });
  }, [user, settings, categories, folders, rawItems, wirds, sessions, dailySummaries, readingLogs, reminders]);

  const importBackup = useCallback(
    async (
      payload: WirdiBackupPayload,
      mode: 'merge_preserve_history' | 'replace_library_keep_history'
    ) => {
      if (!user) throw new Error('يجب تسجيل الدخول لاستيراد النسخة الاحتياطية.');
      await importBackupToFirestore(user.uid, payload, mode);
    },
    [user]
  );

  return (
    <AppDataContext.Provider
      value={{
        settings,
        categories,
        folders,
        items,
        trashedItems,
        wirds,
        sessions,
        dailySummaries,
        readingProgressList,
        readingLogs,
        reminders,
        loadingData,
        dataError,
        isOnline,
        syncState,
        todaySummary,
        tapItem,
        resetItemCounter,
        resetWirdCounters,
        upsertItem,
        importLibraryItems,
        duplicateItem,
        softDeleteItem,
        restoreItem,
        removeItemPermanently,
        moveItemOrder,
        upsertCategory,
        removeCategory,
        upsertFolder,
        removeFolder,
        upsertWird,
        duplicateWird,
        removeWird,
        saveReadingState,
        logReadingEvent,
        upsertReminder,
        removeReminder,
        updateSettings,
        exportBackup,
        importBackup
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}

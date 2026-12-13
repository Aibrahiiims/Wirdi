import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
  type Unsubscribe
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../config/firebase';
import {
  DEFAULT_DHIKR_CATEGORIES,
  DEFAULT_DUA_CATEGORIES,
  DEFAULT_LIBRARY_CATEGORIES,
  DEFAULT_SETTINGS,
  STARTER_ITEMS
} from '../constants/defaults';
import type {
  Category,
  CountEvent,
  DailySummary,
  DhikrSession,
  Folder,
  LibraryItem,
  ReadingLogEntry,
  ReadingProgress,
  Reminder,
  UserProfile,
  UserSettings,
  Wird,
  WirdiBackupPayload
} from '../types/models';

function requireDb() {
  if (!db) {
    throw new Error('قاعدة بيانات Firestore غير مهيأة.');
  }
  return db;
}

function userCol(uid: string, subcollection: string) {
  return collection(requireDb(), 'users', uid, subcollection);
}

function userDoc(uid: string, subcollection: string, docId: string) {
  return doc(requireDb(), 'users', uid, subcollection, docId);
}

export async function ensureUserInitialized(user: User): Promise<void> {
  const firestore = requireDb();
  const now = Date.now();

  const profileRef = userDoc(user.uid, 'profile', 'info');
  const profileSnap = await getDoc(profileRef);

  const profileData: UserProfile = {
    uid: user.uid,
    displayName: user.displayName || 'مستخدم وِردي',
    email: user.email || '',
    photoURL: user.photoURL || null,
    createdAt: profileSnap.exists() ? (profileSnap.data().createdAt as number) || now : now,
    lastLoginAt: now
  };
  await setDoc(profileRef, profileData, { merge: true });

  const settingsRef = userDoc(user.uid, 'settings', 'preferences');
  const settingsSnap = await getDoc(settingsRef);
  if (!settingsSnap.exists()) {
    await setDoc(settingsRef, { ...DEFAULT_SETTINGS, updatedAt: now });
  }

  const categoriesSnap = await getDocs(userCol(user.uid, 'categories'));
  const itemsSnap = await getDocs(userCol(user.uid, 'items'));

  if (categoriesSnap.empty && itemsSnap.empty && !profileSnap.exists()) {
    const batch = writeBatch(firestore);
    for (const cat of [
      ...DEFAULT_DHIKR_CATEGORIES,
      ...DEFAULT_DUA_CATEGORIES,
      ...DEFAULT_LIBRARY_CATEGORIES
    ]) {
      batch.set(userDoc(user.uid, 'categories', cat.id), {
        ...cat,
        createdAt: now,
        updatedAt: now
      });
    }
    for (const item of STARTER_ITEMS) {
      batch.set(userDoc(user.uid, 'items', item.id), {
        ...item,
        createdAt: now,
        updatedAt: now
      });
    }
    await batch.commit();
  }
}

export interface SnapshotSyncMeta {
  hasPendingWrites: boolean;
  fromCache: boolean;
}

export function subscribeSettings(
  uid: string,
  onData: (settings: UserSettings, meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    userDoc(uid, 'settings', 'preferences'),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.exists()) {
        onData(
          { ...DEFAULT_SETTINGS, ...(snap.data() as UserSettings) },
          {
            hasPendingWrites: snap.metadata.hasPendingWrites,
            fromCache: snap.metadata.fromCache
          }
        );
      }
    },
    onError
  );
}

export function subscribeCategories(
  uid: string,
  onData: (categories: Category[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'categories'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as Category),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeFolders(
  uid: string,
  onData: (folders: Folder[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'folders'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as Folder),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeItems(
  uid: string,
  onData: (items: LibraryItem[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'items'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as LibraryItem),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeWirds(
  uid: string,
  onData: (wirds: Wird[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'wirds'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as Wird),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeSessions(
  uid: string,
  onData: (sessions: DhikrSession[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'sessions'), orderBy('lastEventTime', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as DhikrSession),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeDailySummaries(
  uid: string,
  onData: (summaries: DailySummary[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'dailySummaries'), orderBy('dateKey', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as DailySummary),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeReadingProgress(
  uid: string,
  onData: (progressList: ReadingProgress[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'readingProgress'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as ReadingProgress),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeReadingLogs(
  uid: string,
  onData: (logs: ReadingLogEntry[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'readingLogs'), orderBy('timestamp', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as ReadingLogEntry),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export function subscribeReminders(
  uid: string,
  onData: (reminders: Reminder[], meta: SnapshotSyncMeta) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(userCol(uid, 'reminders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      onData(
        snap.docs.map((d) => d.data() as Reminder),
        {
          hasPendingWrites: snap.metadata.hasPendingWrites,
          fromCache: snap.metadata.fromCache
        }
      );
    },
    onError
  );
}

export async function fetchAllEventsForExport(uid: string): Promise<CountEvent[]> {
  const q = query(userCol(uid, 'events'), orderBy('timestamp', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as CountEvent);
}

export async function saveSettings(uid: string, settings: UserSettings): Promise<void> {
  await setDoc(userDoc(uid, 'settings', 'preferences'), settings);
}

export async function saveCategory(uid: string, category: Category): Promise<void> {
  await setDoc(userDoc(uid, 'categories', category.id), category);
}

export async function deleteCategory(uid: string, categoryId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'categories', categoryId));
}

export async function saveFolder(uid: string, folder: Folder): Promise<void> {
  await setDoc(userDoc(uid, 'folders', folder.id), folder);
}

export async function deleteFolder(uid: string, folderId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'folders', folderId));
}

export async function saveItem(uid: string, item: LibraryItem): Promise<void> {
  await setDoc(userDoc(uid, 'items', item.id), item);
}

export async function deleteItemPermanently(uid: string, itemId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'items', itemId));
}

export async function saveItemsBatch(uid: string, items: LibraryItem[]): Promise<void> {
  const chunkSize = 400;
  for (let i = 0; i < items.length; i += chunkSize) {
    const batch = writeBatch(requireDb());
    for (const item of items.slice(i, i + chunkSize)) {
      batch.set(userDoc(uid, 'items', item.id), item);
    }
    await batch.commit();
  }
}

export async function saveWird(uid: string, wird: Wird): Promise<void> {
  await setDoc(userDoc(uid, 'wirds', wird.id), wird);
}

export async function deleteWird(uid: string, wirdId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'wirds', wirdId));
}

export async function saveReadingProgress(uid: string, progress: ReadingProgress): Promise<void> {
  await setDoc(userDoc(uid, 'readingProgress', progress.id), progress);
}

export async function saveReadingLog(uid: string, entry: ReadingLogEntry): Promise<void> {
  await setDoc(userDoc(uid, 'readingLogs', entry.id), entry);
}

export async function saveReminder(uid: string, reminder: Reminder): Promise<void> {
  await setDoc(userDoc(uid, 'reminders', reminder.id), reminder);
}

export async function deleteReminder(uid: string, reminderId: string): Promise<void> {
  await deleteDoc(userDoc(uid, 'reminders', reminderId));
}

export async function commitCountTapBatch(
  uid: string,
  params: {
    updatedItem: LibraryItem;
    event: CountEvent;
    session: DhikrSession;
    dailySummary: DailySummary;
    wird?: Wird | null;
  }
): Promise<void> {
  const batch = writeBatch(requireDb());

  batch.set(userDoc(uid, 'items', params.updatedItem.id), params.updatedItem);
  batch.set(userDoc(uid, 'events', params.event.id), params.event);
  batch.set(userDoc(uid, 'sessions', params.session.id), params.session);
  batch.set(userDoc(uid, 'dailySummaries', params.dailySummary.dateKey), params.dailySummary);

  if (params.wird) {
    batch.set(userDoc(uid, 'wirds', params.wird.id), {
      ...params.wird,
      lastSessionAt: params.event.timestamp,
      updatedAt: params.event.timestamp
    });
  }

  await batch.commit();
}

export async function importBackupToFirestore(
  uid: string,
  payload: WirdiBackupPayload,
  mode: 'merge_preserve_history' | 'replace_library_keep_history'
): Promise<void> {
  const firestore = requireDb();

  if (mode === 'replace_library_keep_history') {
    const existingItems = await getDocs(userCol(uid, 'items'));
    const existingWirds = await getDocs(userCol(uid, 'wirds'));
    const deleteBatch = writeBatch(firestore);
    existingItems.forEach((d) => deleteBatch.delete(d.ref));
    existingWirds.forEach((d) => deleteBatch.delete(d.ref));
    await deleteBatch.commit();
  }

  const allDocs: Array<{ col: string; id: string; data: unknown }> = [
    { col: 'settings', id: 'preferences', data: { ...DEFAULT_SETTINGS, ...payload.settings, updatedAt: Date.now() } },
    ...payload.categories.map((c) => ({ col: 'categories', id: c.id, data: c })),
    ...(payload.folders ?? []).map((f) => ({ col: 'folders', id: f.id, data: f })),
    ...payload.items.map((i) => ({ col: 'items', id: i.id, data: i })),
    ...payload.wirds.map((w) => ({ col: 'wirds', id: w.id, data: w })),
    ...payload.sessions.map((s) => ({ col: 'sessions', id: s.id, data: s })),
    ...payload.dailySummaries.map((d) => ({ col: 'dailySummaries', id: d.dateKey, data: d })),
    ...payload.events.map((e) => ({ col: 'events', id: e.id, data: e })),
    ...(payload.readingLogs ?? []).map((r) => ({ col: 'readingLogs', id: r.id, data: r })),
    ...(payload.reminders ?? []).map((rm) => ({ col: 'reminders', id: rm.id, data: rm }))
  ];

  const chunkSize = 400;
  for (let i = 0; i < allDocs.length; i += chunkSize) {
    const chunk = allDocs.slice(i, i + chunkSize);
    const batch = writeBatch(firestore);
    for (const entry of chunk) {
      batch.set(userDoc(uid, entry.col, entry.id), entry.data, { merge: true });
    }
    await batch.commit();
  }
}

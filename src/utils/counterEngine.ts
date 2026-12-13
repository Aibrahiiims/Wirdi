import type {
  CountEvent,
  DailySummary,
  DhikrSession,
  LibraryItem,
  Wird
} from '../types/models';
import { getLocalDateKey } from './date';

export function generateUniqueId(prefix = ''): string {
  const uuid =
    typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${uuid}` : uuid;
}

export interface RecordTapInput {
  item: LibraryItem;
  categoryName: string;
  wird?: Wird | null;
  existingSessions: DhikrSession[];
  existingDailySummary: DailySummary | null;
  sessionGapMinutes: number;
  now?: number;
  eventId?: string;
}

export interface RecordTapResult {
  updatedItem: LibraryItem;
  event: CountEvent;
  session: DhikrSession;
  isNewSession: boolean;
  dailySummary: DailySummary;
}

/**
 * محرك العدّ المفرد (Single Counter Engine):
 * - كل ضغطة تضيف +1 فقط.
 * - ينشئ معرفًا فريدًا للعملية لمنع التكرار.
 * - يلتقط نسخة نصية (Snapshot) للذكر والورد لحماية السجل التاريخي عند التعديل أو الحذف.
 * - يربط العملية بالجلسة النشطة أو ينشئ جلسة جديدة إذا تجاوز الخمول المدة المحددة.
 */
export function recordSingleTap(input: RecordTapInput): RecordTapResult {
  const now = input.now ?? Date.now();
  const dateKey = getLocalDateKey(now);
  const gapMs = Math.max(1, input.sessionGapMinutes) * 60 * 1000;
  const eventId = input.eventId ?? generateUniqueId('evt');

  const nextCount = input.item.currentCount + 1;
  const updatedItem: LibraryItem = {
    ...input.item,
    currentCount: nextCount,
    lastUsedAt: now,
    updatedAt: now
  };

  // البحث عن جلسة نشطة لنفس العنصر (ونفس الورد إن وجد) في نفس اليوم
  const activeSession = input.existingSessions
    .filter(
      (s) =>
        s.dateKey === dateKey &&
        s.itemId === input.item.id &&
        (s.wirdId ?? null) === (input.wird?.id ?? null) &&
        now - s.lastEventTime <= gapMs
    )
    .sort((a, b) => b.lastEventTime - a.lastEventTime)[0];

  let session: DhikrSession;
  let isNewSession = false;

  if (activeSession) {
    session = {
      ...activeSession,
      lastEventTime: now,
      count: activeSession.count + 1,
      durationMs: Math.max(0, now - activeSession.startTime)
    };
  } else {
    isNewSession = true;
    session = {
      id: generateUniqueId('ses'),
      itemId: input.item.id,
      itemTextSnapshot: input.item.text,
      itemTypeSnapshot: input.item.type,
      wirdId: input.wird?.id ?? null,
      wirdTitleSnapshot: input.wird?.title ?? null,
      dateKey,
      startTime: now,
      lastEventTime: now,
      count: 1,
      durationMs: 0
    };
  }

  const event: CountEvent = {
    id: eventId,
    itemId: input.item.id,
    itemTextSnapshot: input.item.text,
    itemTypeSnapshot: input.item.type,
    categoryNameSnapshot: input.categoryName,
    wirdId: input.wird?.id ?? null,
    wirdTitleSnapshot: input.wird?.title ?? null,
    delta: 1,
    timestamp: now,
    dateKey,
    sessionId: session.id
  };

  const prevSummary: DailySummary = input.existingDailySummary ?? {
    dateKey,
    totalCount: 0,
    sessionsCount: 0,
    uniqueItemIds: [],
    itemBreakdown: {},
    completedGoals: [],
    incompleteGoals: [],
    updatedAt: now
  };

  const prevBreakdown = prevSummary.itemBreakdown[input.item.id];
  const newItemDayCount = (prevBreakdown?.count ?? 0) + 1;

  const updatedBreakdown = {
    ...prevSummary.itemBreakdown,
    [input.item.id]: {
      itemId: input.item.id,
      textSnapshot: input.item.text,
      count: newItemDayCount,
      goalSnapshot: input.item.goal
    }
  };

  const uniqueItemIds = prevSummary.uniqueItemIds.includes(input.item.id)
    ? prevSummary.uniqueItemIds
    : [...prevSummary.uniqueItemIds, input.item.id];

  // حساب الأهداف المكتملة وغير المكتملة بناءً على الحالة الحالية
  const completedSet = new Set(prevSummary.completedGoals);
  const incompleteSet = new Set(prevSummary.incompleteGoals);

  if (input.item.goal !== null && input.item.goal > 0) {
    if (nextCount >= input.item.goal) {
      completedSet.add(input.item.id);
      incompleteSet.delete(input.item.id);
    } else {
      incompleteSet.add(input.item.id);
    }
  }

  const dailySummary: DailySummary = {
    dateKey,
    totalCount: prevSummary.totalCount + 1,
    sessionsCount: prevSummary.sessionsCount + (isNewSession ? 1 : 0),
    uniqueItemIds,
    itemBreakdown: updatedBreakdown,
    completedGoals: Array.from(completedSet),
    incompleteGoals: Array.from(incompleteSet),
    updatedAt: now
  };

  return {
    updatedItem,
    event,
    session,
    isNewSession,
    dailySummary
  };
}

/**
 * تصفير عداد العنصر فقط دون المساس بالسجل التاريخي (events / sessions / dailySummaries).
 */
export function resetItemCountOnly(item: LibraryItem, now: number = Date.now()): LibraryItem {
  return {
    ...item,
    currentCount: 0,
    updatedAt: now
  };
}

export interface PeriodReport {
  startDateKey: string;
  endDateKey: string;
  totalCount: number;
  totalSessions: number;
  activeDays: number;
  topItems: Array<{
    itemId: string;
    textSnapshot: string;
    count: number;
  }>;
  dailyTotals: Array<{
    dateKey: string;
    count: number;
    sessionsCount: number;
  }>;
}

export function buildPeriodReport(
  summaries: DailySummary[],
  startDateKey: string,
  endDateKey: string
): PeriodReport {
  const filtered = summaries
    .filter((s) => s.dateKey >= startDateKey && s.dateKey <= endDateKey)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  let totalCount = 0;
  let totalSessions = 0;
  let activeDays = 0;
  const itemTotals = new Map<string, { itemId: string; textSnapshot: string; count: number }>();

  for (const day of filtered) {
    if (day.totalCount > 0) activeDays += 1;
    totalCount += day.totalCount;
    totalSessions += day.sessionsCount;

    for (const entry of Object.values(day.itemBreakdown)) {
      const existing = itemTotals.get(entry.itemId);
      if (existing) {
        existing.count += entry.count;
        existing.textSnapshot = entry.textSnapshot;
      } else {
        itemTotals.set(entry.itemId, {
          itemId: entry.itemId,
          textSnapshot: entry.textSnapshot,
          count: entry.count
        });
      }
    }
  }

  const topItems = Array.from(itemTotals.values()).sort((a, b) => b.count - a.count);
  const dailyTotals = filtered.map((d) => ({
    dateKey: d.dateKey,
    count: d.totalCount,
    sessionsCount: d.sessionsCount
  }));

  return {
    startDateKey,
    endDateKey,
    totalCount,
    totalSessions,
    activeDays,
    topItems,
    dailyTotals
  };
}

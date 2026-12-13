import { describe, expect, it } from 'vitest';
import {
  buildPeriodReport,
  recordSingleTap,
  resetItemCountOnly
} from '../utils/counterEngine';
import type { LibraryItem } from '../types/models';

const baseItem: LibraryItem = {
  id: 'itm-1',
  type: 'dhikr',
  text: 'سُبْحَانَ اللَّهِ',
  categoryId: 'cat-tasbih',
  currentCount: 0,
  goal: 33,
  source: 'صحيح مسلم',
  sourceType: 'hadith_authentic',
  notes: '',
  isFavorite: false,
  enableCounter: true,
  order: 1,
  lastUsedAt: null,
  createdAt: 1000,
  updatedAt: 1000
};

describe('Single Counter & Session Engine', () => {
  it('increments counter by exactly +1 per tap and creates a unique event', () => {
    const t1 = new Date(2026, 11, 9, 10, 0, 0).getTime();
    const res = recordSingleTap({
      item: baseItem,
      categoryName: 'التسبيح',
      existingSessions: [],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t1,
      eventId: 'evt-unique-1'
    });

    expect(res.updatedItem.currentCount).toBe(1);
    expect(res.event.delta).toBe(1);
    expect(res.event.id).toBe('evt-unique-1');
    expect(res.event.itemTextSnapshot).toBe('سُبْحَانَ اللَّهِ');
    expect(res.isNewSession).toBe(true);
    expect(res.session.count).toBe(1);
    expect(res.dailySummary.totalCount).toBe(1);
    expect(res.dailySummary.sessionsCount).toBe(1);
  });

  it('groups taps within sessionGapMinutes into the same session and starts a new session after gap', () => {
    const t1 = new Date(2026, 11, 9, 10, 0, 0).getTime();
    const res1 = recordSingleTap({
      item: baseItem,
      categoryName: 'التسبيح',
      existingSessions: [],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t1
    });

    // بعد 5 دقائق -> نفس الجلسة
    const t2 = t1 + 5 * 60 * 1000;
    const res2 = recordSingleTap({
      item: res1.updatedItem,
      categoryName: 'التسبيح',
      existingSessions: [res1.session],
      existingDailySummary: res1.dailySummary,
      sessionGapMinutes: 30,
      now: t2
    });

    expect(res2.isNewSession).toBe(false);
    expect(res2.session.id).toBe(res1.session.id);
    expect(res2.session.count).toBe(2);
    expect(res2.session.durationMs).toBe(5 * 60 * 1000);
    expect(res2.dailySummary.sessionsCount).toBe(1);

    // بعد 31 دقيقة من آخر ضغطة -> جلسة جديدة
    const t3 = t2 + 31 * 60 * 1000;
    const res3 = recordSingleTap({
      item: res2.updatedItem,
      categoryName: 'التسبيح',
      existingSessions: [res2.session],
      existingDailySummary: res2.dailySummary,
      sessionGapMinutes: 30,
      now: t3
    });

    expect(res3.isNewSession).toBe(true);
    expect(res3.session.id).not.toBe(res2.session.id);
    expect(res3.dailySummary.sessionsCount).toBe(2);
    expect(res3.dailySummary.totalCount).toBe(3);
  });

  it('allows counting past goal and marks goal as completed', () => {
    const itemAt32: LibraryItem = { ...baseItem, currentCount: 32, goal: 33 };
    const t1 = new Date(2026, 11, 9, 11, 0, 0).getTime();
    const res33 = recordSingleTap({
      item: itemAt32,
      categoryName: 'التسبيح',
      existingSessions: [],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t1
    });
    expect(res33.updatedItem.currentCount).toBe(33);
    expect(res33.dailySummary.completedGoals).toContain('itm-1');

    const res34 = recordSingleTap({
      item: res33.updatedItem,
      categoryName: 'التسبيح',
      existingSessions: [res33.session],
      existingDailySummary: res33.dailySummary,
      sessionGapMinutes: 30,
      now: t1 + 1000
    });
    expect(res34.updatedItem.currentCount).toBe(34);
  });

  it('resets item currentCount without altering historical daily summaries or snapshots', () => {
    const t1 = new Date(2026, 11, 9, 12, 0, 0).getTime();
    const res1 = recordSingleTap({
      item: baseItem,
      categoryName: 'التسبيح',
      existingSessions: [],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t1
    });

    const resetItem = resetItemCountOnly(res1.updatedItem, t1 + 5000);
    expect(resetItem.currentCount).toBe(0);
    // السجل التاريخي لم يتأثر
    expect(res1.dailySummary.totalCount).toBe(1);
    expect(res1.event.itemTextSnapshot).toBe('سُبْحَانَ اللَّهِ');
  });

  it('builds accurate period reports across date ranges', () => {
    const t1 = new Date(2026, 11, 8, 9, 0, 0).getTime();
    const day1 = recordSingleTap({
      item: baseItem,
      categoryName: 'التسبيح',
      existingSessions: [],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t1
    });

    const t2 = new Date(2026, 11, 9, 9, 0, 0).getTime();
    const day2 = recordSingleTap({
      item: day1.updatedItem,
      categoryName: 'التسبيح',
      existingSessions: [day1.session],
      existingDailySummary: null,
      sessionGapMinutes: 30,
      now: t2
    });

    const report = buildPeriodReport(
      [day1.dailySummary, day2.dailySummary],
      '2026-12-08',
      '2026-12-09'
    );
    expect(report.totalCount).toBe(2);
    expect(report.totalSessions).toBe(2);
    expect(report.activeDays).toBe(2);
    expect(report.topItems[0].count).toBe(2);
  });
});

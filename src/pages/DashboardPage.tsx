import React from 'react';
import {
  BookHeart,
  BookOpen,
  CheckCircle2,
  FileUp,
  FolderHeart,
  History,
  Layers,
  Play,
  Sparkles,
  Star,
  Target
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/AppDataContext';
import type { AppTab, Wird } from '../types/models';
import { formatArabicDate, getLocalDateKey, getTimeGreeting } from '../utils/date';
import type { ReadingSessionRequest } from '../components/ReadingModeModal';

interface DashboardPageProps {
  onNavigate: (tab: AppTab) => void;
  onStartWird: (wird: Wird) => void;
  onOpenReading: (req: ReadingSessionRequest) => void;
  onOpenImport: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onStartWird,
  onOpenReading,
  onOpenImport
}) => {
  const { user } = useAuth();
  const {
    items,
    wirds,
    todaySummary,
    settings,
    readingProgressList,
    tapItem
  } = useAppData();

  const firstName = user?.displayName?.split(' ')[0] || 'بك';
  const todayKey = getLocalDateKey();
  const totalToday = todaySummary?.totalCount ?? 0;
  const sessionsToday = todaySummary?.sessionsCount ?? 0;
  const uniqueItemsToday = todaySummary?.uniqueItemIds.length ?? 0;

  const activeGoals = items.filter((i) => i.goal !== null && i.goal > 0);
  const completedGoalsCount = activeGoals.filter(
    (i) => i.currentCount >= (i.goal ?? 0)
  ).length;

  const lastWird =
    [...wirds]
      .filter((w) => w.lastSessionAt !== null)
      .sort((a, b) => (b.lastSessionAt ?? 0) - (a.lastSessionAt ?? 0))[0] ?? wirds[0];

  const lastReading = readingProgressList[0] ?? null;

  const morningItems = items.filter((i) => i.categoryId === 'cat-sabah');
  const eveningItems = items.filter((i) => i.categoryId === 'cat-masa');

  const favorites = items.filter((i) => i.isFavorite).slice(0, 4);
  const recentItems = [...items]
    .filter((i) => i.lastUsedAt !== null)
    .sort((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0))
    .slice(0, 4);

  const resumeLastReading = () => {
    if (!lastReading) return;
    const resolvedItems = lastReading.itemIds
      .map((id) => items.find((i) => i.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (resolvedItems.length === 0) return;
    onOpenReading({
      progressId: lastReading.id,
      contextType: lastReading.contextType,
      contextId: lastReading.contextId,
      contextTitle: lastReading.contextTitle,
      items: resolvedItems,
      initialIndex: lastReading.currentIndex,
      initialMode: lastReading.mode
    });
  };

  return (
    <div className="page-stack">
      <section className="hero-greeting">
        <div>
          <p className="date-label">{formatArabicDate(todayKey)}</p>
          <h2 className="page-title">
            {getTimeGreeting()}، {firstName}
          </h2>
        </div>
      </section>

      <section className="stats-grid" aria-label="ملخص اليوم">
        <div className="stat-card stat-primary">
          <span className="stat-label">إجمالي التكرارات اليوم</span>
          <strong className="stat-value">{totalToday}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">جلسات الذكر اليوم</span>
          <strong className="stat-value">{sessionsToday}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">عناصر مستخدمة اليوم</span>
          <strong className="stat-value">{uniqueItemsToday}</strong>
        </div>
      </section>

      {/* استكمال القراءة من آخر موضع */}
      {lastReading && (
        <section className="section-block">
          <div className="continue-wird-card">
            <div>
              <span className="muted-text">استكمال القراءة من آخر موضع</span>
              <h4>{lastReading.contextTitle}</h4>
              <p className="muted-text">{lastReading.currentItemTextSnapshot.slice(0, 75)}</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={resumeLastReading}>
              <BookOpen size={16} />
              <span>استكمال</span>
            </button>
          </div>
        </section>
      )}

      {/* أذكار الصباح والمساء السريعة */}
      {(morningItems.length > 0 || eveningItems.length > 0) && (
        <section className="section-block">
          <h3>أذكار الصباح والمساء</h3>
          <div className="recent-grid">
            {morningItems.length > 0 && (
              <button
                type="button"
                className="recent-item-btn"
                onClick={() =>
                  onOpenReading({
                    progressId: 'cat:cat-sabah',
                    contextType: 'category',
                    contextId: 'cat-sabah',
                    contextTitle: 'أذكار الصباح',
                    items: morningItems,
                    initialIndex: 0,
                    initialMode: 'sequential'
                  })
                }
              >
                <span>قراءة أذكار الصباح ({morningItems.length})</span>
                <BookOpen size={17} />
              </button>
            )}
            {eveningItems.length > 0 && (
              <button
                type="button"
                className="recent-item-btn"
                onClick={() =>
                  onOpenReading({
                    progressId: 'cat:cat-masa',
                    contextType: 'category',
                    contextId: 'cat-masa',
                    contextTitle: 'أذكار المساء',
                    items: eveningItems,
                    initialIndex: 0,
                    initialMode: 'sequential'
                  })
                }
              >
                <span>قراءة أذكار المساء ({eveningItems.length})</span>
                <BookOpen size={17} />
              </button>
            )}
          </div>
        </section>
      )}

      {/* متابعة الورد */}
      {lastWird && (
        <section className="section-block">
          <div className="section-header">
            <h3>الأوراد النشطة</h3>
            <button type="button" className="btn-link" onClick={() => onNavigate('wirds')}>
              كل الأوراد
            </button>
          </div>
          <div className="continue-wird-card">
            <div>
              <h4>{lastWird.title}</h4>
              {lastWird.description && <p className="muted-text">{lastWird.description}</p>}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onStartWird(lastWird)}
            >
              <Play size={16} />
              <span>متابعة</span>
            </button>
          </div>
        </section>
      )}

      {/* الأهداف النشطة */}
      {settings.showGoalsOnDashboard && activeGoals.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h3>
              <Target size={18} className="inline-icon" />
              <span>الأهداف النشطة ({completedGoalsCount}/{activeGoals.length})</span>
            </h3>
          </div>
          <div className="goals-list">
            {activeGoals.slice(0, 4).map((item) => {
              const pct = Math.min(100, Math.round((item.currentCount / (item.goal ?? 1)) * 100));
              const done = item.currentCount >= (item.goal ?? 0);
              return (
                <div key={item.id} className="goal-row">
                  <div className="goal-row-top">
                    <span className="goal-text">{item.text}</span>
                    <span className="goal-numbers">
                      {done && <CheckCircle2 size={14} className="inline-icon text-success" />}
                      {item.currentCount} / {item.goal}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* المفضلة */}
      {favorites.length > 0 && (
        <section className="section-block">
          <h3>
            <Star size={16} className="inline-icon" />
            <span>المفضلة</span>
          </h3>
          <div className="recent-grid">
            {favorites.map((item) => (
              <button
                key={item.id}
                type="button"
                className="recent-item-btn"
                onClick={() =>
                  item.type === 'dhikr'
                    ? tapItem(item)
                    : onOpenReading({
                        progressId: `single:${item.id}`,
                        contextType: 'single',
                        contextId: item.id,
                        contextTitle: item.title || 'قراءة',
                        items: [item],
                        initialIndex: 0,
                        initialMode: 'single'
                      })
                }
              >
                <span className="recent-text">{item.title || item.text}</span>
                {item.type === 'dhikr' && (
                  <span className="recent-count">{item.currentCount}</span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* آخر العناصر المستخدمة */}
      {recentItems.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h3>آخر العناصر المستخدمة</h3>
            <button type="button" className="btn-link" onClick={() => onNavigate('adhkar')}>
              فتح الأذكار
            </button>
          </div>
          <div className="recent-grid">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="recent-item-btn"
                onClick={() => (item.type === 'dhikr' ? tapItem(item) : onNavigate('duas'))}
              >
                <span className="recent-text">{item.text}</span>
                {item.type === 'dhikr' && (
                  <span className="recent-count">{item.currentCount}</span>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* اختصارات سريعة */}
      <section className="section-block">
        <h3>اختصارات سريعة</h3>
        <div className="shortcuts-grid">
          <button type="button" className="shortcut-card" onClick={() => onNavigate('library')}>
            <FolderHeart size={22} />
            <span>مكتبتي</span>
          </button>
          <button type="button" className="shortcut-card" onClick={onOpenImport}>
            <FileUp size={22} />
            <span>نقل من Keep</span>
          </button>
          <button type="button" className="shortcut-card" onClick={() => onNavigate('adhkar')}>
            <Sparkles size={22} />
            <span>الأذكار</span>
          </button>
          <button type="button" className="shortcut-card" onClick={() => onNavigate('duas')}>
            <BookHeart size={22} />
            <span>الأدعية</span>
          </button>
          <button type="button" className="shortcut-card" onClick={() => onNavigate('wirds')}>
            <Layers size={22} />
            <span>الأوراد</span>
          </button>
          <button type="button" className="shortcut-card" onClick={() => onNavigate('history')}>
            <History size={22} />
            <span>السجل</span>
          </button>
        </div>
      </section>
    </div>
  );
};

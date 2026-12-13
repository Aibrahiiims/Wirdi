import React, { useMemo, useState } from 'react';
import { BarChart3, BookOpen, Calendar, Clock, Layers } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import { buildPeriodReport } from '../utils/counterEngine';
import {
  formatArabicDate,
  formatArabicTime,
  formatDurationArabic,
  getDateRangeKeys,
  getLocalDateKey
} from '../utils/date';

type HistorySubTab = 'daily' | 'sessions' | 'reading' | 'reports';
type ReportRange = 'daily' | 'weekly' | 'monthly' | 'custom';

export const HistoryPage: React.FC = () => {
  const { dailySummaries, sessions, readingLogs, readingProgressList, items } = useAppData();
  const todayKey = getLocalDateKey();

  const [subTab, setSubTab] = useState<HistorySubTab>('daily');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [sessionItemFilter, setSessionItemFilter] = useState<string>('all');

  const [reportRange, setReportRange] = useState<ReportRange>('weekly');
  const [customStart, setCustomStart] = useState<string>(getDateRangeKeys(7)[0]);
  const [customEnd, setCustomEnd] = useState<string>(todayKey);

  const selectedDaySummary = useMemo(
    () => dailySummaries.find((d) => d.dateKey === selectedDateKey) ?? null,
    [dailySummaries, selectedDateKey]
  );

  const sessionUniqueItems = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      if (!map.has(s.itemId)) {
        map.set(s.itemId, s.itemTextSnapshot);
      }
    }
    return Array.from(map.entries()).map(([id, text]) => ({ id, text }));
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) =>
      sessionItemFilter === 'all' ? true : s.itemId === sessionItemFilter
    );
  }, [sessions, sessionItemFilter]);

  const report = useMemo(() => {
    let start = todayKey;
    let end = todayKey;
    if (reportRange === 'weekly') {
      const keys = getDateRangeKeys(7);
      start = keys[0];
      end = keys[keys.length - 1];
    } else if (reportRange === 'monthly') {
      const keys = getDateRangeKeys(30);
      start = keys[0];
      end = keys[keys.length - 1];
    } else if (reportRange === 'custom') {
      start = customStart <= customEnd ? customStart : customEnd;
      end = customStart <= customEnd ? customEnd : customStart;
    }
    return buildPeriodReport(dailySummaries, start, end);
  }, [dailySummaries, reportRange, customStart, customEnd, todayKey]);

  const maxDayTotal = Math.max(1, ...report.dailyTotals.map((d) => d.count));

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">السجل والتقارير</h2>
          <p className="muted-text">سجل تاريخي محفوظ للعدّ والجلسات والقراءة لا يتأثر بتصفير العدادات أو التعديل.</p>
        </div>
      </div>

      <div className="segmented-control">
        <button
          type="button"
          className={subTab === 'daily' ? 'is-active' : ''}
          onClick={() => setSubTab('daily')}
        >
          <Calendar size={16} />
          <span>اليومي</span>
        </button>
        <button
          type="button"
          className={subTab === 'sessions' ? 'is-active' : ''}
          onClick={() => setSubTab('sessions')}
        >
          <Clock size={16} />
          <span>الجلسات</span>
        </button>
        <button
          type="button"
          className={subTab === 'reading' ? 'is-active' : ''}
          onClick={() => setSubTab('reading')}
        >
          <BookOpen size={16} />
          <span>القراءة</span>
        </button>
        <button
          type="button"
          className={subTab === 'reports' ? 'is-active' : ''}
          onClick={() => setSubTab('reports')}
        >
          <BarChart3 size={16} />
          <span>التقارير</span>
        </button>
      </div>

      {subTab === 'daily' && (
        <div className="history-section">
          <div className="toolbar">
            <label htmlFor="history-date-picker" className="date-picker-label">
              اختر التاريخ:
            </label>
            <input
              id="history-date-picker"
              type="date"
              value={selectedDateKey}
              max={todayKey}
              onChange={(e) => setSelectedDateKey(e.target.value)}
            />
          </div>

          <p className="date-heading">{formatArabicDate(selectedDateKey)}</p>

          {!selectedDaySummary || selectedDaySummary.totalCount === 0 ? (
            <div className="empty-state">
              <p>لا توجد عمليات عدّ مسجلة في هذا اليوم.</p>
            </div>
          ) : (
            <>
              <div className="stats-grid">
                <div className="stat-card stat-primary">
                  <span className="stat-label">إجمالي التكرارات</span>
                  <strong className="stat-value">{selectedDaySummary.totalCount}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">عدد الجلسات</span>
                  <strong className="stat-value">{selectedDaySummary.sessionsCount}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">الأذكار المستخدمة</span>
                  <strong className="stat-value">{selectedDaySummary.uniqueItemIds.length}</strong>
                </div>
              </div>

              <div className="panel">
                <h3>توزيع التكرارات على العناصر</h3>
                <ul className="breakdown-list">
                  {Object.values(selectedDaySummary.itemBreakdown)
                    .sort((a, b) => b.count - a.count)
                    .map((entry) => (
                      <li key={entry.itemId} className="breakdown-row">
                        <span className="breakdown-text">{entry.textSnapshot}</span>
                        <span className="breakdown-count">
                          {entry.count}
                          {entry.goalSnapshot ? ` / ${entry.goalSnapshot}` : ''}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>

              {(selectedDaySummary.completedGoals.length > 0 ||
                selectedDaySummary.incompleteGoals.length > 0) && (
                <div className="panel">
                  <h3>حالة الأهداف في هذا اليوم</h3>
                  <div className="goals-status-grid">
                    <div>
                      <strong className="text-success">
                        أهداف مكتملة ({selectedDaySummary.completedGoals.length})
                      </strong>
                      <ul className="simple-list">
                        {selectedDaySummary.completedGoals.map((id) => {
                          const snap =
                            selectedDaySummary.itemBreakdown[id]?.textSnapshot ||
                            items.find((i) => i.id === id)?.text ||
                            id;
                          return <li key={id}>{snap}</li>;
                        })}
                      </ul>
                    </div>
                    <div>
                      <strong className="muted-text">
                        أهداف لم تكتمل ({selectedDaySummary.incompleteGoals.length})
                      </strong>
                      <ul className="simple-list">
                        {selectedDaySummary.incompleteGoals.map((id) => {
                          const snap =
                            selectedDaySummary.itemBreakdown[id]?.textSnapshot ||
                            items.find((i) => i.id === id)?.text ||
                            id;
                          return <li key={id}>{snap}</li>;
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {subTab === 'sessions' && (
        <div className="history-section">
          <div className="toolbar">
            <label htmlFor="session-item-filter">تصفية حسب الذكر:</label>
            <select
              id="session-item-filter"
              value={sessionItemFilter}
              onChange={(e) => setSessionItemFilter(e.target.value)}
            >
              <option value="all">جميع العناصر</option>
              {sessionUniqueItems.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.text.slice(0, 60)}
                </option>
              ))}
            </select>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="empty-state">
              <p>لم تُسجل جلسات عدّ بعد.</p>
            </div>
          ) : (
            <div className="sessions-list">
              {filteredSessions.map((ses) => (
                <article key={ses.id} className="session-card">
                  <div className="session-card-top">
                    <span className="session-date">{formatArabicDate(ses.dateKey)}</span>
                    <span className="session-count-pill">{ses.count} تكرار</span>
                  </div>
                  <p className="session-text">{ses.itemTextSnapshot}</p>
                  <div className="session-meta">
                    <span>
                      من {formatArabicTime(ses.startTime)} إلى {formatArabicTime(ses.lastEventTime)}
                    </span>
                    <span>المدة: {formatDurationArabic(ses.durationMs)}</span>
                    {ses.wirdTitleSnapshot && (
                      <span className="session-wird-tag">
                        <Layers size={13} />
                        <span>{ses.wirdTitleSnapshot}</span>
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'reading' && (
        <div className="history-section">
          {readingProgressList.length > 0 && (
            <div className="panel">
              <h3>آخر مواضع القراءة المحفوظة</h3>
              <ul className="breakdown-list">
                {readingProgressList.map((prog) => (
                  <li key={prog.id} className="breakdown-row">
                    <div>
                      <strong>{prog.contextTitle}</strong>
                      <p className="muted-text">{prog.currentItemTextSnapshot.slice(0, 80)}</p>
                    </div>
                    <span className="breakdown-count">
                      موضع {prog.currentIndex + 1} / {prog.itemIds.length}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {readingLogs.length === 0 ? (
            <div className="empty-state">
              <p>لم تُسجل قراءات بعد. افتح وضع القراءة من أي قسم أو ورد.</p>
            </div>
          ) : (
            <div className="sessions-list">
              {readingLogs.slice(0, 60).map((log) => (
                <article key={log.id} className="session-card">
                  <div className="session-card-top">
                    <span className="session-date">
                      {formatArabicDate(log.dateKey)} — {formatArabicTime(log.timestamp)}
                    </span>
                    <span className="session-count-pill">{log.contextTitle}</span>
                  </div>
                  <p className="session-text">{log.itemTextSnapshot}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'reports' && (
        <div className="history-section">
          <div className="chips-scroll">
            <button
              type="button"
              className={`chip ${reportRange === 'daily' ? 'is-selected' : ''}`}
              onClick={() => setReportRange('daily')}
            >
              اليوم
            </button>
            <button
              type="button"
              className={`chip ${reportRange === 'weekly' ? 'is-selected' : ''}`}
              onClick={() => setReportRange('weekly')}
            >
              آخر 7 أيام
            </button>
            <button
              type="button"
              className={`chip ${reportRange === 'monthly' ? 'is-selected' : ''}`}
              onClick={() => setReportRange('monthly')}
            >
              آخر 30 يومًا
            </button>
            <button
              type="button"
              className={`chip ${reportRange === 'custom' ? 'is-selected' : ''}`}
              onClick={() => setReportRange('custom')}
            >
              فترة مخصصة
            </button>
          </div>

          {reportRange === 'custom' && (
            <div className="form-row">
              <div className="form-field">
                <label htmlFor="rep-start">من تاريخ</label>
                <input
                  id="rep-start"
                  type="date"
                  value={customStart}
                  max={todayKey}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="rep-end">إلى تاريخ</label>
                <input
                  id="rep-end"
                  type="date"
                  value={customEnd}
                  max={todayKey}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="stats-grid">
            <div className="stat-card stat-primary">
              <span className="stat-label">إجمالي التكرارات في الفترة</span>
              <strong className="stat-value">{report.totalCount}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">إجمالي الجلسات</span>
              <strong className="stat-value">{report.totalSessions}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">الأيام النشطة</span>
              <strong className="stat-value">{report.activeDays}</strong>
            </div>
          </div>

          {report.dailyTotals.length > 0 && (
            <div className="panel">
              <h3>التوزيع اليومي خلال الفترة</h3>
              <div className="mini-bars">
                {report.dailyTotals.map((d) => (
                  <div key={d.dateKey} className="mini-bar-row">
                    <span className="mini-bar-date">{d.dateKey}</span>
                    <div className="mini-bar-track">
                      <div
                        className="mini-bar-fill"
                        style={{ width: `${Math.round((d.count / maxDayTotal) * 100)}%` }}
                      />
                    </div>
                    <span className="mini-bar-val">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="panel">
            <h3>أكثر الأذكار استخدامًا</h3>
            {report.topItems.length === 0 ? (
              <p className="muted-text">لا توجد بيانات مسجلة في هذه الفترة.</p>
            ) : (
              <ul className="breakdown-list">
                {report.topItems.map((it) => (
                  <li key={it.itemId} className="breakdown-row">
                    <span className="breakdown-text">{it.textSnapshot}</span>
                    <span className="breakdown-count">{it.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Maximize2,
  Minimize2,
  Plus,
  X
} from 'lucide-react';
import type { LibraryItem, ReadingProgress, ReadingViewMode } from '../types/models';
import { useAppData } from '../contexts/AppDataContext';

export interface ReadingSessionRequest {
  progressId: string;
  contextType: ReadingProgress['contextType'];
  contextId: string;
  contextTitle: string;
  items: LibraryItem[];
  initialIndex?: number;
  initialMode?: ReadingViewMode;
}

interface ReadingModeModalProps {
  request: ReadingSessionRequest | null;
  onClose: () => void;
}

export const ReadingModeModal: React.FC<ReadingModeModalProps> = ({ request, onClose }) => {
  const { settings, updateSettings, tapItem, saveReadingState, logReadingEvent } = useAppData();

  const [mode, setMode] = useState<ReadingViewMode>('sequential');
  const [index, setIndex] = useState(0);
  const [showIndex, setShowIndex] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontScale, setFontScale] = useState(1.45);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!request) return;
    setMode(request.initialMode ?? 'sequential');
    setIndex(
      Math.min(
        Math.max(0, request.initialIndex ?? 0),
        Math.max(0, request.items.length - 1)
      )
    );
    setShowIndex(false);
  }, [request]);

  // حفظ موضع القراءة تلقائيًا عند تغيّر العنصر أو النمط
  useEffect(() => {
    if (!request || request.items.length === 0) return;
    const current = request.items[index] ?? request.items[0];
    if (!current) return;

    const progress: ReadingProgress = {
      id: request.progressId,
      contextType: request.contextType,
      contextId: request.contextId,
      contextTitle: request.contextTitle,
      itemIds: request.items.map((i) => i.id),
      currentIndex: index,
      currentItemId: current.id,
      currentItemTextSnapshot: current.text,
      mode,
      updatedAt: Date.now()
    };
    saveReadingState(progress).catch(() => {});
    logReadingEvent(request.contextTitle, current).catch(() => {});
  }, [request, index, mode, saveReadingState, logReadingEvent]);

  if (!request || request.items.length === 0) return null;

  const currentItem = request.items[index] ?? request.items[0];
  const total = request.items.length;

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(total - 1, i + 1));

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement && containerRef.current) {
      try {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } catch {
        setIsFullscreen((p) => !p);
      }
    } else if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      setIsFullscreen((p) => !p);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || mode !== 'sequential') return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) < 50) return;
    // في RTL: السحب لليمين ينتقل للتالي أو السابق بشكل مريح
    if (diff > 50) goNext();
    else goPrev();
  };

  return (
    <div
      ref={containerRef}
      className={`reading-overlay ${isFullscreen ? 'is-fullscreen' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`وضع القراءة: ${request.contextTitle}`}
    >
      {/* شريط التحكم العلوي */}
      <header className="reading-header">
        <div className="reading-title-group">
          <button type="button" className="btn-icon" aria-label="إغلاق وضع القراءة" onClick={onClose}>
            <X size={20} />
          </button>
          <div>
            <h3>{request.contextTitle}</h3>
            {mode === 'sequential' && (
              <span className="muted-text">
                {index + 1} من {total}
              </span>
            )}
          </div>
        </div>

        <div className="reading-controls">
          <div className="segmented-control">
            <button
              type="button"
              className={mode === 'sequential' ? 'is-active' : ''}
              onClick={() => setMode('sequential')}
            >
              متتابع
            </button>
            <button
              type="button"
              className={mode === 'full_list' ? 'is-active' : ''}
              onClick={() => setMode('full_list')}
            >
              القائمة
            </button>
            <button
              type="button"
              className={mode === 'single' ? 'is-active' : ''}
              onClick={() => setMode('single')}
            >
              مستقل
            </button>
          </div>

          {total > 1 && (
            <button
              type="button"
              className="btn-icon"
              title="فهرس العناصر"
              onClick={() => setShowIndex((p) => !p)}
            >
              <List size={18} />
            </button>
          )}

          <button
            type="button"
            className="btn-icon"
            title={isFullscreen ? 'تصغير' : 'ملء الشاشة'}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      {/* أدوات الخط وتباعد الأسطر */}
      <div className="reading-typography-bar">
        <label>
          <span>حجم الخط</span>
          <input
            type="range"
            min={1.1}
            max={2.2}
            step={0.1}
            value={fontScale}
            onChange={(e) => setFontScale(Number(e.target.value))}
          />
        </label>
        <label>
          <span>تباعد الأسطر</span>
          <input
            type="range"
            min={1.6}
            max={2.5}
            step={0.1}
            value={settings.readingLineHeight}
            onChange={(e) => updateSettings({ readingLineHeight: Number(e.target.value) })}
          />
        </label>
      </div>

      {/* فهرس التنقل السريع */}
      {showIndex && (
        <aside className="reading-index-drawer">
          <h4>فهرس {request.contextTitle}</h4>
          <ul>
            {request.items.map((it, idx) => (
              <li key={it.id}>
                <button
                  type="button"
                  className={idx === index ? 'is-active' : ''}
                  onClick={() => {
                    setIndex(idx);
                    setShowIndex(false);
                  }}
                >
                  <span className="idx-num">{idx + 1}.</span>
                  <span className="idx-text">{it.title || it.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {/* محتوى القراءة */}
      <div
        className="reading-body"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {mode === 'full_list' ? (
          <div className="reading-full-list">
            {request.items.map((it, idx) => (
              <article key={it.id} className="reading-card">
                <div className="reading-card-meta">
                  <span>#{idx + 1}</span>
                  {it.source && (
                    <span className="reading-source">
                      <BookOpen size={13} />
                      {it.source}
                    </span>
                  )}
                </div>
                {it.title && <h4 className="reading-item-title">{it.title}</h4>}
                <p
                  className="reading-text"
                  style={{ fontSize: `${fontScale}rem`, lineHeight: settings.readingLineHeight }}
                >
                  {it.text}
                </p>
                {(it.type === 'dhikr' || it.enableCounter) && (
                  <div className="reading-counter-row">
                    <button
                      type="button"
                      className="btn btn-soft"
                      onClick={() => tapItem(it)}
                    >
                      <Plus size={15} />
                      <span>عدّ ({it.currentCount}{it.goal ? ` / ${it.goal}` : ''})</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="reading-single-wrap">
            <article className="reading-card reading-card-hero">
              {currentItem.title && <h4 className="reading-item-title">{currentItem.title}</h4>}
              <p
                className="reading-text"
                style={{ fontSize: `${fontScale}rem`, lineHeight: settings.readingLineHeight }}
              >
                {currentItem.text}
              </p>

              {currentItem.source && (
                <div className="reading-source-box">
                  <BookOpen size={15} />
                  <span>{currentItem.source}</span>
                  {currentItem.authenticityGrade && (
                    <span className="source-pill">{currentItem.authenticityGrade}</span>
                  )}
                </div>
              )}

              {(currentItem.type === 'dhikr' || currentItem.enableCounter) && (
                <div className="reading-counter-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => tapItem(currentItem)}
                  >
                    <Plus size={17} />
                    <span>
                      عدّ (+1) — الحالي: {currentItem.currentCount}
                      {currentItem.goal ? ` / ${currentItem.goal}` : ''}
                    </span>
                  </button>
                </div>
              )}
            </article>

            {mode === 'sequential' && total > 1 && (
              <div className="reading-nav-bar">
                <button
                  type="button"
                  className="btn btn-soft"
                  disabled={index === 0}
                  onClick={goPrev}
                >
                  <ChevronRight size={18} />
                  <span>السابق</span>
                </button>
                <div className="progress-track reading-progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.round(((index + 1) / total) * 100)}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={index >= total - 1}
                  onClick={goNext}
                >
                  <span>التالي</span>
                  <ChevronLeft size={18} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

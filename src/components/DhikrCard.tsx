import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  MoreVertical,
  RotateCcw,
  Star,
  Trash2
} from 'lucide-react';
import type { Category, LibraryItem } from '../types/models';

interface DhikrCardProps {
  item: LibraryItem;
  category?: Category;
  onTap: (item: LibraryItem) => void;
  onReset: (item: LibraryItem) => void;
  onEdit: (item: LibraryItem) => void;
  onDelete: (item: LibraryItem) => void;
  onToggleFavorite: (item: LibraryItem) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

const SOURCE_LABELS: Record<LibraryItem['sourceType'], string> = {
  quran: 'قرآن كريم',
  hadith_authentic: 'مأثور',
  athar: 'أثر',
  personal: 'نص شخصي'
};

export const DhikrCard: React.FC<DhikrCardProps> = ({
  item,
  category,
  onTap,
  onReset,
  onEdit,
  onDelete,
  onToggleFavorite,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false
}) => {
  const [pulse, setPulse] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastTapTimeRef = useRef<number>(0);

  const hasGoal = item.goal !== null && item.goal > 0;
  const goalReached = hasGoal && item.currentCount >= (item.goal ?? 0);
  const progressPct = hasGoal
    ? Math.min(100, Math.round((item.currentCount / (item.goal ?? 1)) * 100))
    : 0;

  const triggerSingleTap = () => {
    const now = performance.now();
    // منع تسجيل الضغطة مرتين بسبب تداخل أحداث اللمس والنقر خلال نافذة قصيرة جدًا
    if (now - lastTapTimeRef.current < 80) return;
    lastTapTimeRef.current = now;

    if (menuOpen) {
      setMenuOpen(false);
      return;
    }

    setPulse(true);
    window.setTimeout(() => setPulse(false), 180);
    onTap(item);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerSingleTap();
    }
  };

  const stop = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <article
      className={`dhikr-card ${pulse ? 'is-pulsing' : ''} ${goalReached ? 'is-completed' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${item.text} — العدد الحالي ${item.currentCount}${hasGoal ? ` من ${item.goal}` : ''}. اضغط للعدّ`}
      onClick={triggerSingleTap}
      onKeyDown={handleCardKeyDown}
    >
      {/* شريط الإدارة المستقل — لا يزيد العداد عند الضغط عليه */}
      <div className="card-top-bar" onClick={stop} onKeyDown={stop}>
        <div className="card-badges">
          <span
            className="category-pill"
            style={{
              backgroundColor: category ? `${category.color}18` : undefined,
              color: category?.color
            }}
          >
            {category?.name ?? 'أذكار عامة'}
          </span>
          <span className={`source-pill source-${item.sourceType}`}>
            {SOURCE_LABELS[item.sourceType]}
          </span>
        </div>

        <div className="card-actions" onClick={stop}>
          <button
            type="button"
            className={`btn-icon ${item.isFavorite ? 'is-fav' : ''}`}
            title={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            aria-label={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item);
            }}
          >
            <Star size={16} fill={item.isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className="btn-icon"
            title="تصفير العداد"
            aria-label="تصفير العداد"
            onClick={(e) => {
              e.stopPropagation();
              onReset(item);
            }}
          >
            <RotateCcw size={16} />
          </button>

          <button
            type="button"
            className="btn-icon"
            title="تعديل"
            aria-label="تعديل الذكر"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(item);
            }}
          >
            <Edit3 size={16} />
          </button>

          <div className="menu-wrapper">
            <button
              type="button"
              className="btn-icon"
              title="خيارات إضافية"
              aria-label="خيارات إضافية"
              aria-expanded={menuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
            >
              <MoreVertical size={16} />
            </button>

            {menuOpen && (
              <div className="dropdown-menu" onClick={stop}>
                {onMoveUp && (
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onMoveUp();
                    }}
                  >
                    <ArrowUp size={14} />
                    <span>نقل للأعلى</span>
                  </button>
                )}
                {onMoveDown && (
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onMoveDown();
                    }}
                  >
                    <ArrowDown size={14} />
                    <span>نقل للأسفل</span>
                  </button>
                )}
                <button
                  type="button"
                  className="danger-text"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDelete(item);
                  }}
                >
                  <Trash2 size={14} />
                  <span>حذف العنصر</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* منطقة الذكر والعدّ الرئيسية */}
      <div className="dhikr-body">
        <p className="dhikr-text">{item.text}</p>
        {item.source && <p className="dhikr-source">{item.source}</p>}
      </div>

      {/* شريط العداد والهدف */}
      <div className="dhikr-footer">
        <div className="counter-display">
          <span className="counter-number">{item.currentCount}</span>
          {hasGoal && <span className="counter-goal">/ {item.goal}</span>}
          {goalReached && (
            <span className="goal-complete-badge">
              <CheckCircle2 size={15} />
              <span>اكتمل الهدف</span>
            </span>
          )}
        </div>
        <span className="tap-hint">اضغط في أي مكان بالبطاقة للعدّ (+1)</span>
      </div>

      {hasGoal && (
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      )}
    </article>
  );
};

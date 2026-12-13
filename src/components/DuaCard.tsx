import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Edit3,
  MoreVertical,
  RotateCcw,
  Star,
  Trash2
} from 'lucide-react';
import type { Category, LibraryItem } from '../types/models';

interface DuaCardProps {
  item: LibraryItem;
  category?: Category;
  onEdit: (item: LibraryItem) => void;
  onDelete: (item: LibraryItem) => void;
  onToggleFavorite: (item: LibraryItem) => void;
  onTapOptionalCounter?: (item: LibraryItem) => void;
  onResetOptionalCounter?: (item: LibraryItem) => void;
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

export const DuaCard: React.FC<DuaCardProps> = ({
  item,
  category,
  onEdit,
  onDelete,
  onToggleFavorite,
  onTapOptionalCounter,
  onResetOptionalCounter,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false
}) => {
  const isLong = item.text.length > 220;
  const [expanded, setExpanded] = useState(!isLong);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <article className="dua-card">
      <div className="card-top-bar">
        <div className="card-badges">
          <span
            className="category-pill"
            style={{
              backgroundColor: category ? `${category.color}18` : undefined,
              color: category?.color
            }}
          >
            {category?.name ?? 'أدعية عامة'}
          </span>
          <span className={`source-pill source-${item.sourceType}`}>
            {SOURCE_LABELS[item.sourceType]}
          </span>
        </div>

        <div className="card-actions">
          <button
            type="button"
            className={`btn-icon ${item.isFavorite ? 'is-fav' : ''}`}
            title={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            aria-label={item.isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            onClick={() => onToggleFavorite(item)}
          >
            <Star size={16} fill={item.isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className="btn-icon"
            title="تعديل"
            aria-label="تعديل الدعاء"
            onClick={() => onEdit(item)}
          >
            <Edit3 size={16} />
          </button>

          <div className="menu-wrapper">
            <button
              type="button"
              className="btn-icon"
              title="خيارات إضافية"
              aria-label="خيارات إضافية"
              onClick={() => setMenuOpen((p) => !p)}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div className="dropdown-menu">
                {onMoveUp && (
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => {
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
                    onClick={() => {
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
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(item);
                  }}
                >
                  <Trash2 size={14} />
                  <span>حذف الدعاء</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="dua-body">
        <p className={`dua-text ${!expanded && isLong ? 'is-clamped' : ''}`}>{item.text}</p>

        {isLong && (
          <button
            type="button"
            className="btn-text-toggle"
            onClick={() => setExpanded((p) => !p)}
          >
            {expanded ? (
              <>
                <ChevronUp size={15} />
                <span>طي النص</span>
              </>
            ) : (
              <>
                <ChevronDown size={15} />
                <span>قراءة الدعاء كاملًا</span>
              </>
            )}
          </button>
        )}

        {item.source && (
          <div className="dua-meta-row">
            <BookOpen size={14} />
            <span>{item.source}</span>
          </div>
        )}

        {item.notes && <p className="dua-notes">ملاحظة: {item.notes}</p>}
      </div>

      {item.enableCounter && onTapOptionalCounter && (
        <div className="dua-optional-counter">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => onTapOptionalCounter(item)}
          >
            <span>تكرار الدعاء ({item.currentCount})</span>
            {item.goal ? <span> / {item.goal}</span> : null}
          </button>
          {onResetOptionalCounter && item.currentCount > 0 && (
            <button
              type="button"
              className="btn-icon"
              title="تصفير العداد"
              onClick={() => onResetOptionalCounter(item)}
            >
              <RotateCcw size={15} />
            </button>
          )}
        </div>
      )}
    </article>
  );
};

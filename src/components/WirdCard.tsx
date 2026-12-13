import React from 'react';
import { Edit3, Play, RotateCcw, Trash2, Layers } from 'lucide-react';
import type { LibraryItem, Wird } from '../types/models';

interface WirdCardProps {
  wird: Wird;
  items: LibraryItem[];
  onStartSession: (wird: Wird) => void;
  onEdit: (wird: Wird) => void;
  onReset: (wird: Wird) => void;
  onDelete: (wird: Wird) => void;
}

export const WirdCard: React.FC<WirdCardProps> = ({
  wird,
  items,
  onStartSession,
  onEdit,
  onReset,
  onDelete
}) => {
  const wirdItems = wird.itemIds
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is LibraryItem => Boolean(i));

  const totalCount = wirdItems.reduce((sum, i) => sum + i.currentCount, 0);
  const itemsWithGoals = wirdItems.filter((i) => i.goal && i.goal > 0);
  const completedItems = itemsWithGoals.filter((i) => i.currentCount >= (i.goal ?? 0)).length;

  const progressPct = wird.goal && wird.goal > 0
    ? Math.min(100, Math.round((totalCount / wird.goal) * 100))
    : itemsWithGoals.length > 0
      ? Math.round((completedItems / itemsWithGoals.length) * 100)
      : 0;

  return (
    <article className="wird-card">
      <div className="card-top-bar">
        <span className="wird-badge">
          <Layers size={14} />
          <span>{wirdItems.length} عناصر</span>
        </span>
        <div className="card-actions">
          <button
            type="button"
            className="btn-icon"
            title="تصفير عدادات الورد"
            aria-label="تصفير عدادات الورد"
            onClick={() => onReset(wird)}
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            className="btn-icon"
            title="تعديل الورد"
            aria-label="تعديل الورد"
            onClick={() => onEdit(wird)}
          >
            <Edit3 size={16} />
          </button>
          <button
            type="button"
            className="btn-icon danger-text"
            title="حذف الورد"
            aria-label="حذف الورد"
            onClick={() => onDelete(wird)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <h3 className="wird-title">{wird.title}</h3>
      {wird.description && <p className="wird-desc">{wird.description}</p>}

      <div className="wird-stats-row">
        <span>إجمالي التكرارات الحالية: {totalCount}</span>
        {wird.goal ? <span>الهدف: {wird.goal}</span> : null}
      </div>

      {(wird.goal || itemsWithGoals.length > 0) && (
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      )}

      <div className="wird-footer">
        <button
          type="button"
          className="btn btn-primary btn-full"
          disabled={wirdItems.length === 0}
          onClick={() => onStartSession(wird)}
        >
          <Play size={16} />
          <span>{totalCount > 0 ? 'متابعة جلسة الورد' : 'بدء جلسة الورد'}</span>
        </button>
      </div>
    </article>
  );
};

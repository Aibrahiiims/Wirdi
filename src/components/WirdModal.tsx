import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import type { LibraryItem, Wird } from '../types/models';
import { generateUniqueId } from '../utils/counterEngine';

interface WirdModalProps {
  open: boolean;
  initialWird?: Wird | null;
  allItems: LibraryItem[];
  nextOrder: number;
  onSave: (wird: Wird) => Promise<void>;
  onClose: () => void;
}

export const WirdModal: React.FC<WirdModalProps> = ({
  open,
  initialWird,
  allItems,
  nextOrder,
  onSave,
  onClose
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goalStr, setGoalStr] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialWird) {
      setTitle(initialWird.title);
      setDescription(initialWird.description);
      setGoalStr(initialWird.goal !== null ? String(initialWird.goal) : '');
      setSelectedIds(initialWird.itemIds);
    } else {
      setTitle('');
      setDescription('');
      setGoalStr('');
      setSelectedIds([]);
    }
    setError(null);
  }, [open, initialWird]);

  if (!open) return null;

  const availableItems = allItems.filter((i) => !selectedIds.includes(i.id));

  const addItem = (id: string) => setSelectedIds((prev) => [...prev, id]);
  const removeItem = (id: string) => setSelectedIds((prev) => prev.filter((x) => x !== id));
  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('يرجى إدخال اسم الورد.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('اختر عنصرًا واحدًا على الأقل داخل الورد.');
      return;
    }

    let parsedGoal: number | null = null;
    if (goalStr.trim() !== '') {
      const n = Number(goalStr.trim());
      if (!Number.isInteger(n) || n <= 0) {
        setError('الهدف يجب أن يكون رقمًا صحيحًا موجبًا أو يُترك فارغًا.');
        return;
      }
      parsedGoal = n;
    }

    setSaving(true);
    setError(null);
    try {
      const now = Date.now();
      await onSave({
        id: initialWird?.id ?? generateUniqueId('wrd'),
        title: title.trim(),
        description: description.trim(),
        itemIds: selectedIds,
        goal: parsedGoal,
        lastSessionAt: initialWird?.lastSessionAt ?? null,
        order: initialWird?.order ?? nextOrder,
        createdAt: initialWird?.createdAt ?? now,
        updatedAt: now
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الورد.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{initialWird ? 'تعديل الورد' : 'إنشاء ورد جديد'}</h3>
          <button type="button" className="btn-icon" aria-label="إغلاق" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="wird-title">اسم الورد *</label>
              <input
                id="wird-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ورد الصباح أو ورد ما بعد الصلاة"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="wird-goal">هدف إجمالي اختياري</label>
              <input
                id="wird-goal"
                type="number"
                min={1}
                inputMode="numeric"
                value={goalStr}
                onChange={(e) => setGoalStr(e.target.value)}
                placeholder="مفتوح"
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="wird-desc">وصف مختصر (اختياري)</label>
            <input
              id="wird-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ملاحظة أو وصف لهذا الورد..."
            />
          </div>

          <div className="wird-builder-grid">
            <div className="wird-builder-col">
              <h4>عناصر الورد بالترتيب ({selectedIds.length})</h4>
              {selectedIds.length === 0 ? (
                <p className="muted-text">لم تختر أي عناصر بعد.</p>
              ) : (
                <ul className="wird-pick-list">
                  {selectedIds.map((id, idx) => {
                    const item = allItems.find((i) => i.id === id);
                    if (!item) return null;
                    return (
                      <li key={id} className="wird-pick-item">
                        <span className="pick-text">{item.text}</span>
                        <div className="pick-actions">
                          <button
                            type="button"
                            className="btn-icon"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            title="أعلى"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon"
                            disabled={idx === selectedIds.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            title="أسفل"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon danger-text"
                            onClick={() => removeItem(id)}
                            title="إزالة"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="wird-builder-col">
              <h4>إضافة من مكتبتك</h4>
              {availableItems.length === 0 ? (
                <p className="muted-text">كل عناصر المكتبة مضافة بالفعل.</p>
              ) : (
                <ul className="wird-pick-list">
                  {availableItems.map((item) => (
                    <li key={item.id} className="wird-pick-item">
                      <span className="pick-text">{item.text}</span>
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        onClick={() => addItem(item.id)}
                      >
                        <Plus size={14} />
                        <span>إضافة</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ...' : 'حفظ الورد'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Category, Folder, ItemType, LibraryItem, SourceType } from '../types/models';
import { generateUniqueId } from '../utils/counterEngine';

interface ItemModalProps {
  open: boolean;
  initialItem?: LibraryItem | null;
  defaultType: ItemType;
  categories: Category[];
  folders?: Folder[];
  nextOrder: number;
  onSave: (item: LibraryItem) => Promise<void>;
  onClose: () => void;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  open,
  initialItem,
  defaultType,
  categories,
  folders = [],
  nextOrder,
  onSave,
  onClose
}) => {
  const [type, setType] = useState<ItemType>(defaultType);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [folderId, setFolderId] = useState('');
  const [goalStr, setGoalStr] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('personal');
  const [source, setSource] = useState('');
  const [authenticityGrade, setAuthenticityGrade] = useState('');
  const [notes, setNotes] = useState('');
  const [enableCounter, setEnableCounter] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialItem) {
      setType(initialItem.type);
      setTitle(initialItem.title ?? '');
      setText(initialItem.text);
      setCategoryId(initialItem.categoryId);
      setFolderId(initialItem.folderId ?? '');
      setGoalStr(initialItem.goal !== null ? String(initialItem.goal) : '');
      setSourceType(initialItem.sourceType);
      setSource(initialItem.source);
      setAuthenticityGrade(initialItem.authenticityGrade ?? '');
      setNotes(initialItem.notes);
      setEnableCounter(initialItem.enableCounter ?? initialItem.type === 'dhikr');
    } else {
      setType(defaultType);
      setTitle('');
      setText('');
      const firstCat = categories.find((c) => c.type === defaultType);
      setCategoryId(firstCat?.id ?? '');
      setFolderId('');
      setGoalStr('');
      setSourceType(defaultType === 'note' || defaultType === 'list' ? 'note' : 'personal');
      setSource('');
      setAuthenticityGrade('');
      setNotes('');
      setEnableCounter(defaultType === 'dhikr');
    }
    setError(null);
  }, [open, initialItem, defaultType, categories]);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    const valid = filteredCategories.some((c) => c.id === categoryId);
    if (!valid && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, filteredCategories, categoryId, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('يرجى إدخال النص.');
      return;
    }

    let parsedGoal: number | null = null;
    if (goalStr.trim() !== '') {
      const n = Number(goalStr.trim());
      if (!Number.isInteger(n) || n <= 0) {
        setError('الهدف يجب أن يكون رقمًا صحيحًا أكبر من الصفر أو يُترك فارغًا.');
        return;
      }
      parsedGoal = n;
    }

    setSaving(true);
    setError(null);
    try {
      const now = Date.now();
      const item: LibraryItem = {
        id: initialItem?.id ?? generateUniqueId('itm'),
        type,
        title: title.trim() || undefined,
        text: trimmed,
        checklist:
          type === 'list'
            ? initialItem?.checklist ??
              trimmed
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => ({ id: generateUniqueId('chk'), text: l, checked: false }))
            : undefined,
        categoryId: categoryId || filteredCategories[0]?.id || 'cat-general-dhikr',
        folderId: folderId || null,
        currentCount: initialItem?.currentCount ?? 0,
        goal: parsedGoal,
        source: source.trim(),
        sourceType,
        authenticityGrade: authenticityGrade.trim() || undefined,
        notes: notes.trim(),
        isFavorite: initialItem?.isFavorite ?? false,
        isPinned: initialItem?.isPinned ?? false,
        enableCounter: type === 'dhikr' ? true : enableCounter,
        deletedAt: initialItem?.deletedAt ?? null,
        order: initialItem?.order ?? nextOrder,
        lastUsedAt: initialItem?.lastUsedAt ?? null,
        createdAt: initialItem?.createdAt ?? now,
        updatedAt: now
      };
      await onSave(item);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ العنصر.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{initialItem ? 'تعديل العنصر' : 'إضافة عنصر جديد'}</h3>
          <button type="button" className="btn-icon" aria-label="إغلاق" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label>النوع</label>
            <div className="segmented-control">
              <button
                type="button"
                className={type === 'dhikr' ? 'is-active' : ''}
                onClick={() => {
                  setType('dhikr');
                  setEnableCounter(true);
                }}
              >
                ذكر
              </button>
              <button
                type="button"
                className={type === 'dua' ? 'is-active' : ''}
                onClick={() => {
                  setType('dua');
                  if (!initialItem) setEnableCounter(false);
                }}
              >
                دعاء
              </button>
              <button
                type="button"
                className={type === 'note' ? 'is-active' : ''}
                onClick={() => {
                  setType('note');
                  setEnableCounter(false);
                }}
              >
                ملاحظة
              </button>
              <button
                type="button"
                className={type === 'list' ? 'is-active' : ''}
                onClick={() => {
                  setType('list');
                  setEnableCounter(false);
                }}
              >
                قائمة
              </button>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="item-title">عنوان اختياري</label>
            <input
              id="item-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: دعاء قضاء الحاجة أو فائدة..."
            />
          </div>

          <div className="form-field">
            <label htmlFor="item-text">
              {type === 'list' ? 'عناصر القائمة (كل سطر عنصر) *' : 'النص *'}
            </label>
            <textarea
              id="item-text"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="اكتب النص كاملًا دون اختصار..."
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="item-category">التصنيف</label>
              <select
                id="item-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {folders.length > 0 && (
              <div className="form-field">
                <label htmlFor="item-folder">المجلد (اختياري)</label>
                <select
                  id="item-folder"
                  value={folderId}
                  onChange={(e) => setFolderId(e.target.value)}
                >
                  <option value="">بدون مجلد</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(type === 'dhikr' || type === 'dua') && (
              <div className="form-field">
                <label htmlFor="item-goal">الهدف الاختياري</label>
                <input
                  id="item-goal"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={goalStr}
                  onChange={(e) => setGoalStr(e.target.value)}
                  placeholder="مفتوح"
                />
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="item-source-type">التصنيف الشرعي للنص</label>
              <select
                id="item-source-type"
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as SourceType)}
              >
                <option value="personal">دعاء / نص شخصي</option>
                <option value="quran">آية قرآنية</option>
                <option value="dua_quran">دعاء قرآني</option>
                <option value="hadith_authentic">ذكر مأثور</option>
                <option value="dua_nabawi">دعاء نبوي</option>
                <option value="athar">أثر</option>
                <option value="note">ملاحظة خاصة</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="item-source">المصدر / التخريج (اختياري)</label>
              <input
                id="item-source"
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="مثال: صحيح مسلم (597)"
              />
            </div>

            <div className="form-field">
              <label htmlFor="item-grade">درجة الصحة (اختياري)</label>
              <input
                id="item-grade"
                type="text"
                value={authenticityGrade}
                onChange={(e) => setAuthenticityGrade(e.target.value)}
                placeholder="مثال: صحيح / متفق عليه"
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="item-notes">ملاحظات شخصية (اختياري)</label>
            <input
              id="item-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظة تذكيرية لك..."
            />
          </div>

          {type === 'dua' && (
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={enableCounter}
                onChange={(e) => setEnableCounter(e.target.checked)}
              />
              <span>إظهار عدّاد اختياري لهذا الدعاء</span>
            </label>
          )}

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'جارٍ الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

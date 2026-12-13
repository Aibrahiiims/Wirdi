import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileUp, X } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { ItemType, LibraryItem } from '../types/models';
import { generateUniqueId } from '../utils/counterEngine';
import {
  detectDuplicates,
  parseCsvImport,
  parseJsonImport,
  parsePlainTextImport,
  type ParsedImportCandidate
} from '../utils/importParser';

interface ImportLibraryModalProps {
  open: boolean;
  onClose: () => void;
}

export const ImportLibraryModal: React.FC<ImportLibraryModalProps> = ({ open, onClose }) => {
  const { items, categories, folders, importLibraryItems } = useAppData();

  const [targetType, setTargetType] = useState<ItemType>('dua');
  const [targetCategoryId, setTargetCategoryId] = useState<string>('');
  const [targetFolderId, setTargetFolderId] = useState<string>('');
  const [rawText, setRawText] = useState('');
  const [candidates, setCandidates] = useState<ParsedImportCandidate[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  const matchingCategories = useMemo(
    () => categories.filter((c) => c.type === targetType),
    [categories, targetType]
  );

  if (!open) return null;

  const selectedCatId =
    matchingCategories.some((c) => c.id === targetCategoryId)
      ? targetCategoryId
      : matchingCategories[0]?.id ?? categories[0]?.id ?? 'cat-dua-personal';

  const handleAnalyzeText = () => {
    setError(null);
    setSuccessInfo(null);
    if (!rawText.trim()) {
      setError('ألصق نصًا أو ارفع ملفًا أولًا للمعاينة.');
      return;
    }
    const parsed = parsePlainTextImport(rawText, targetType);
    const withDups = detectDuplicates(parsed, items);
    setCandidates(withDups);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccessInfo(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const allParsed: Omit<ParsedImportCandidate, 'isDuplicate' | 'duplicateOfId'>[] = [];
    for (const file of files) {
      const content = await file.text();
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        const res = parseJsonImport(content, targetType);
        if (res.error) {
          setError(`${file.name}: ${res.error}`);
        } else {
          allParsed.push(...res.items);
        }
      } else if (lower.endsWith('.csv')) {
        allParsed.push(...parseCsvImport(content, targetType));
      } else {
        allParsed.push(...parsePlainTextImport(content, targetType));
      }
    }

    setCandidates(detectDuplicates(allParsed, items));
    e.target.value = '';
  };

  const duplicatesCount = candidates.filter((c) => c.isDuplicate).length;
  const toImport = candidates.filter((c) => (skipDuplicates ? !c.isDuplicate : true));

  const handleConfirmImport = async () => {
    if (toImport.length === 0) {
      setError('لا توجد عناصر جديدة للاستيراد.');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const now = Date.now();
      const baseOrder = items.length + 1;
      const newItems: LibraryItem[] = toImport.map((c, idx) => ({
        id: generateUniqueId('itm'),
        type: c.type,
        title: c.title,
        text: c.text,
        checklist: c.checklist,
        categoryId: selectedCatId,
        folderId: targetFolderId || null,
        currentCount: 0,
        goal: null,
        source: c.source,
        sourceType: c.sourceType,
        notes: '',
        isFavorite: false,
        isPinned: false,
        enableCounter: c.type === 'dhikr',
        deletedAt: null,
        order: baseOrder + idx,
        lastUsedAt: null,
        createdAt: now,
        updatedAt: now
      }));

      await importLibraryItems(newItems);
      setSuccessInfo(
        `تم استيراد ${newItems.length} عنصرًا بنجاح. إجمالي مكتبتك الآن: ${items.length + newItems.length} عنصرًا.`
      );
      setCandidates([]);
      setRawText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ العناصر المستوردة.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>نقل مكتبتي إلى وِردي</h3>
          <button type="button" className="btn-icon" aria-label="إغلاق" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <p className="muted-text">
          استورد أذكارك وأدعيتك وملاحظاتك من ملفات Google Takeout (JSON) أو TXT أو CSV أو باللصق المباشر. تبقى نصوصك كما هي دون تعديل تلقائي ودون حذف بياناتك الحالية.
        </p>

        <div className="form-row">
          <div className="form-field">
            <label>نوع المحتوى المستورد</label>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as ItemType)}
            >
              <option value="dua">أدعية</option>
              <option value="dhikr">أذكار</option>
              <option value="note">ملاحظات خاصة</option>
              <option value="list">قوائم</option>
            </select>
          </div>

          <div className="form-field">
            <label>التصنيف المستهدف</label>
            <select
              value={selectedCatId}
              onChange={(e) => setTargetCategoryId(e.target.value)}
            >
              {matchingCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>المجلد (اختياري)</label>
            <select
              value={targetFolderId}
              onChange={(e) => setTargetFolderId(e.target.value)}
            >
              <option value="">بدون مجلد</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="paste-import-area">لصق النصوص مباشرة (افصل كل عنصر بسطر فارغ)</label>
          <textarea
            id="paste-import-area"
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="ألصق هنا الأدعية أو الأذكار أو الملاحظات المنسوخة من Google Keep أو تطبيقك القديم..."
          />
          <div className="toolbar">
            <button type="button" className="btn btn-soft btn-sm" onClick={handleAnalyzeText}>
              معاينة النص الملصوق
            </button>
            <label className="btn btn-soft btn-sm">
              <FileUp size={15} />
              <span>رفع ملف (JSON / TXT / CSV)</span>
              <input
                type="file"
                multiple
                accept=".json,.txt,.csv,application/json,text/plain,text/csv"
                hidden
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {successInfo && (
          <div className="success-banner">
            <CheckCircle2 size={16} />
            <span>{successInfo}</span>
          </div>
        )}

        {candidates.length > 0 && (
          <div className="panel">
            <div className="page-header-row">
              <strong>
                معاينة الاستيراد ({candidates.length} عنصرًا — عدد مكتبتك الحالي: {items.length})
              </strong>
              {duplicatesCount > 0 && (
                <span className="warning-pill">
                  <AlertTriangle size={14} />
                  <span>{duplicatesCount} مكرر</span>
                </span>
              )}
            </div>

            {duplicatesCount > 0 && (
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={skipDuplicates}
                  onChange={(e) => setSkipDuplicates(e.target.checked)}
                />
                <span>تخطي العناصر المكررة تلقائيًا (دون حذف أي بيانات موجودة)</span>
              </label>
            )}

            <ul className="import-preview-list">
              {candidates.slice(0, 25).map((c) => (
                <li key={c.tempId} className={c.isDuplicate ? 'is-dup' : ''}>
                  <span>{c.title ? `${c.title}: ` : ''}{c.text.slice(0, 110)}</span>
                  {c.isDuplicate && <small className="muted-text">(مكرر)</small>}
                </li>
              ))}
              {candidates.length > 25 && (
                <li className="muted-text">... و{candidates.length - 25} عناصر أخرى</li>
              )}
            </ul>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setCandidates([])}
              >
                مسح المعاينة
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={importing || toImport.length === 0}
                onClick={handleConfirmImport}
              >
                {importing ? 'جارٍ الحفظ...' : `استيراد (${toImport.length}) عنصر`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

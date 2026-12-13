import React, { useMemo, useState } from 'react';
import { BookOpen, Folder as FolderIcon, Layers, Search, X } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { AppTab, LibraryItem, Wird } from '../types/models';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onOpenReadingItem: (item: LibraryItem) => void;
  onNavigateTab: (tab: AppTab) => void;
  onStartWird: (wird: Wird) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onOpenReadingItem,
  onNavigateTab,
  onStartWird
}) => {
  const { items, categories, folders, wirds } = useAppData();
  const [queryText, setQueryText] = useState('');

  const q = queryText.trim().toLowerCase();

  const matchedItems = useMemo(() => {
    if (!q) return [];
    return items.filter((item) => {
      const catName = categories.find((c) => c.id === item.categoryId)?.name.toLowerCase() ?? '';
      const folderName =
        folders.find((f) => f.id === item.folderId)?.name.toLowerCase() ?? '';
      const checklistText = (item.checklist ?? [])
        .map((c) => c.text.toLowerCase())
        .join(' ');
      return (
        (item.title ?? '').toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        catName.includes(q) ||
        folderName.includes(q) ||
        checklistText.includes(q)
      );
    });
  }, [q, items, categories, folders]);

  const matchedWirds = useMemo(() => {
    if (!q) return [];
    return wirds.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q)
    );
  }, [q, wirds]);

  const matchedFolders = useMemo(() => {
    if (!q) return [];
    return folders.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
    );
  }, [q, folders]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>البحث الشامل في وِردي</h3>
          <button type="button" className="btn-icon" aria-label="إغلاق" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="search-box">
          <Search size={18} />
          <input
            type="search"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="ابحث داخل الأذكار، الأدعية الطويلة، الملاحظات، الأوراد، المصادر، أو المجلدات..."
          />
        </div>

        {!q ? (
          <p className="muted-text">اكتب أي كلمة للبحث في جميع محتويات مكتبتك وأورادك.</p>
        ) : matchedItems.length === 0 && matchedWirds.length === 0 && matchedFolders.length === 0 ? (
          <div className="empty-state">
            <p>لم يتم العثور على نتائج مطابقة لـ "{queryText}".</p>
          </div>
        ) : (
          <div className="search-results-stack">
            {matchedWirds.length > 0 && (
              <div>
                <h4 className="search-group-title">الأوراد ({matchedWirds.length})</h4>
                <ul className="search-results-list">
                  {matchedWirds.map((w) => (
                    <li key={w.id}>
                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => {
                          onClose();
                          onStartWird(w);
                        }}
                      >
                        <Layers size={16} />
                        <div>
                          <strong>{w.title}</strong>
                          <span className="muted-text">الأوراد • {w.itemIds.length} عناصر</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {matchedFolders.length > 0 && (
              <div>
                <h4 className="search-group-title">المجلدات ({matchedFolders.length})</h4>
                <ul className="search-results-list">
                  {matchedFolders.map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        className="search-result-row"
                        onClick={() => {
                          onClose();
                          onNavigateTab('library');
                        }}
                      >
                        <FolderIcon size={16} />
                        <div>
                          <strong>{f.name}</strong>
                          <span className="muted-text">مكتبتي</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {matchedItems.length > 0 && (
              <div>
                <h4 className="search-group-title">العناصر ({matchedItems.length})</h4>
                <ul className="search-results-list">
                  {matchedItems.map((it) => {
                    const cat = categories.find((c) => c.id === it.categoryId);
                    const folder = folders.find((f) => f.id === it.folderId);
                    return (
                      <li key={it.id}>
                        <button
                          type="button"
                          className="search-result-row"
                          onClick={() => {
                            onClose();
                            onOpenReadingItem(it);
                          }}
                        >
                          <BookOpen size={16} />
                          <div className="search-result-text">
                            <strong>{it.title || it.text.slice(0, 90)}</strong>
                            <span className="muted-text">
                              {cat?.name ?? 'مكتبتي'}
                              {folder ? ` / ${folder.name}` : ''}
                              {it.source ? ` • ${it.source}` : ''}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

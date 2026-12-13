import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Copy,
  Edit3,
  FileUp,
  Folder as FolderIcon,
  FolderPlus,
  Pin,
  Plus,
  Search,
  Square,
  Star,
  Trash2
} from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { ItemType, LibraryItem } from '../types/models';
import { generateUniqueId } from '../utils/counterEngine';
import { ConfirmModal } from '../components/ConfirmModal';
import { ItemModal } from '../components/ItemModal';
import type { ReadingSessionRequest } from '../components/ReadingModeModal';

interface LibraryPageProps {
  onOpenImport: () => void;
  onOpenReading: (req: ReadingSessionRequest) => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({ onOpenImport, onOpenReading }) => {
  const {
    items,
    categories,
    folders,
    settings,
    upsertItem,
    duplicateItem,
    softDeleteItem,
    upsertFolder,
    removeFolder
  } = useAppData();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ItemType>('all');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderForm, setShowFolderForm] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<LibraryItem | null>(null);

  const hiddenSet = useMemo(() => new Set(settings.hiddenCategoryIds), [settings.hiddenCategoryIds]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => !hiddenSet.has(i.categoryId))
      .filter((i) => (typeFilter === 'all' ? true : i.type === typeFilter))
      .filter((i) =>
        selectedFolderId === 'all'
          ? true
          : selectedFolderId === 'none'
            ? !i.folderId
            : i.folderId === selectedFolderId
      )
      .filter((i) =>
        q
          ? (i.title ?? '').toLowerCase().includes(q) ||
            i.text.toLowerCase().includes(q) ||
            i.notes.toLowerCase().includes(q) ||
            i.source.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return a.order - b.order;
      });
  }, [items, hiddenSet, typeFilter, selectedFolderId, search]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const now = Date.now();
    await upsertFolder({
      id: generateUniqueId('fld'),
      name: newFolderName.trim(),
      description: '',
      order: folders.length + 1,
      createdAt: now,
      updatedAt: now
    });
    setNewFolderName('');
    setShowFolderForm(false);
  };

  const toggleChecklistItem = async (item: LibraryItem, checkId: string) => {
    if (!item.checklist) return;
    const nextChecklist = item.checklist.map((c) =>
      c.id === checkId ? { ...c, checked: !c.checked } : c
    );
    await upsertItem({ ...item, checklist: nextChecklist, updatedAt: Date.now() });
  };

  const TYPE_LABELS: Record<ItemType, string> = {
    dhikr: 'ذكر',
    dua: 'دعاء',
    note: 'ملاحظة',
    list: 'قائمة'
  };

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">مكتبتي الشخصية</h2>
          <p className="muted-text">كل أذكارك وأدعيتك وملاحظاتك وقوائمك في مكان واحد.</p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-soft" onClick={onOpenImport}>
            <FileUp size={16} />
            <span>نقل مكتبتي إلى وِردي</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
          >
            <Plus size={18} />
            <span>عنصر جديد</span>
          </button>
        </div>
      </div>

      {/* المجلدات */}
      <div className="panel">
        <div className="section-header">
          <h3>
            <FolderIcon size={16} className="inline-icon" />
            <span>المجلدات</span>
          </h3>
          <button
            type="button"
            className="btn-link"
            onClick={() => setShowFolderForm((p) => !p)}
          >
            <FolderPlus size={15} className="inline-icon" />
            <span>مجلد جديد</span>
          </button>
        </div>

        {showFolderForm && (
          <form onSubmit={handleCreateFolder} className="inline-form">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="اسم المجلد..."
            />
            <button type="submit" className="btn btn-primary btn-sm">
              حفظ
            </button>
          </form>
        )}

        <div className="chips-scroll">
          <button
            type="button"
            className={`chip ${selectedFolderId === 'all' ? 'is-selected' : ''}`}
            onClick={() => setSelectedFolderId('all')}
          >
            الكل ({items.length})
          </button>
          <button
            type="button"
            className={`chip ${selectedFolderId === 'none' ? 'is-selected' : ''}`}
            onClick={() => setSelectedFolderId('none')}
          >
            بدون مجلد
          </button>
          {folders.map((f) => (
            <div key={f.id} className="chip-with-delete">
              <button
                type="button"
                className={`chip ${selectedFolderId === f.id ? 'is-selected' : ''}`}
                onClick={() => setSelectedFolderId(f.id)}
              >
                {f.name}
              </button>
              <button
                type="button"
                className="btn-icon"
                title="حذف المجلد"
                onClick={() => removeFolder(f.id)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* البحث والفلترة */}
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في المكتبة..."
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | ItemType)}
        >
          <option value="all">كل الأنواع</option>
          <option value="dhikr">الأذكار</option>
          <option value="dua">الأدعية</option>
          <option value="note">الملاحظات</option>
          <option value="list">القوائم</option>
        </select>
        {filteredItems.length > 0 && (
          <button
            type="button"
            className="btn btn-soft"
            onClick={() =>
              onOpenReading({
                progressId: `lib:${typeFilter}:${selectedFolderId}`,
                contextType: 'folder',
                contextId: selectedFolderId,
                contextTitle: 'قراءة من مكتبتي',
                items: filteredItems,
                initialIndex: 0,
                initialMode: 'full_list'
              })
            }
          >
            <BookOpen size={16} />
            <span>وضع القراءة</span>
          </button>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          <p>لا توجد عناصر مطابقة في مكتبتك.</p>
        </div>
      ) : (
        <div className="library-grid">
          {filteredItems.map((item) => {
            const cat = categories.find((c) => c.id === item.categoryId);
            const folder = folders.find((f) => f.id === item.folderId);
            return (
              <article
                key={item.id}
                className={`library-card type-${item.type} ${item.isPinned ? 'is-pinned' : ''}`}
              >
                <div className="card-top-bar">
                  <div className="card-badges">
                    <span className="category-pill">{TYPE_LABELS[item.type]}</span>
                    {cat && <span className="source-pill">{cat.name}</span>}
                    {folder && <span className="source-pill">{folder.name}</span>}
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className={`btn-icon ${item.isPinned ? 'is-fav' : ''}`}
                      title={item.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}
                      onClick={() =>
                        upsertItem({ ...item, isPinned: !item.isPinned, updatedAt: Date.now() })
                      }
                    >
                      <Pin size={15} />
                    </button>
                    <button
                      type="button"
                      className={`btn-icon ${item.isFavorite ? 'is-fav' : ''}`}
                      title="مفضلة"
                      onClick={() =>
                        upsertItem({ ...item, isFavorite: !item.isFavorite, updatedAt: Date.now() })
                      }
                    >
                      <Star size={15} fill={item.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      title="قراءة مستقلة"
                      onClick={() =>
                        onOpenReading({
                          progressId: `single:${item.id}`,
                          contextType: 'single',
                          contextId: item.id,
                          contextTitle: item.title || TYPE_LABELS[item.type],
                          items: [item],
                          initialIndex: 0,
                          initialMode: 'single'
                        })
                      }
                    >
                      <BookOpen size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      title="نسخ العنصر"
                      onClick={() => duplicateItem(item)}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      title="تعديل"
                      onClick={() => {
                        setEditingItem(item);
                        setModalOpen(true);
                      }}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon danger-text"
                      title="نقل إلى سلة المحذوفات"
                      onClick={() => setDeletingItem(item)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {item.title && <h4 className="library-item-title">{item.title}</h4>}

                {item.type === 'list' && item.checklist && item.checklist.length > 0 ? (
                  <ul className="checklist-view">
                    {item.checklist.map((chk) => (
                      <li key={chk.id}>
                        <button
                          type="button"
                          className={`checklist-btn ${chk.checked ? 'is-checked' : ''}`}
                          onClick={() => toggleChecklistItem(item, chk.id)}
                        >
                          {chk.checked ? <CheckSquare size={16} /> : <Square size={16} />}
                          <span>{chk.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="library-item-text">{item.text}</p>
                )}

                {item.source && <p className="dhikr-source">{item.source}</p>}
              </article>
            );
          })}
        </div>
      )}

      <ItemModal
        open={modalOpen}
        initialItem={editingItem}
        defaultType="note"
        categories={categories}
        folders={folders}
        nextOrder={items.length + 1}
        onSave={upsertItem}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deletingItem)}
        title="نقل إلى سلة المحذوفات"
        message="سيتم نقل العنصر إلى سلة المحذوفات في الإعدادات (يمكنك استعادته لاحقًا)، ولن يتأثر السجل التاريخي."
        confirmLabel="نقل للسلة"
        danger
        onConfirm={async () => {
          if (deletingItem) await softDeleteItem(deletingItem);
          setDeletingItem(null);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
};

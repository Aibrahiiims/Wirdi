import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Star } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { LibraryItem } from '../types/models';
import { DuaCard } from '../components/DuaCard';
import { ItemModal } from '../components/ItemModal';
import { ConfirmModal } from '../components/ConfirmModal';
import type { ReadingSessionRequest } from '../components/ReadingModeModal';

interface DuasPageProps {
  onOpenReading: (req: ReadingSessionRequest) => void;
}

export const DuasPage: React.FC<DuasPageProps> = ({ onOpenReading }) => {
  const {
    items,
    categories,
    folders,
    settings,
    tapItem,
    resetItemCounter,
    upsertItem,
    softDeleteItem,
    moveItemOrder
  } = useAppData();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<LibraryItem | null>(null);

  const hiddenSet = useMemo(() => new Set(settings.hiddenCategoryIds), [settings.hiddenCategoryIds]);

  const duaCategories = useMemo(
    () => categories.filter((c) => c.type === 'dua' && !hiddenSet.has(c.id)),
    [categories, hiddenSet]
  );

  const filteredDuas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => i.type === 'dua' && !hiddenSet.has(i.categoryId))
      .filter((i) => (selectedCategory === 'all' ? true : i.categoryId === selectedCategory))
      .filter((i) => (favoritesOnly ? i.isFavorite : true))
      .filter((i) =>
        q
          ? i.text.toLowerCase().includes(q) ||
            i.source.toLowerCase().includes(q) ||
            i.notes.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => a.order - b.order);
  }, [items, hiddenSet, selectedCategory, favoritesOnly, search]);

  const filteredIds = filteredDuas.map((i) => i.id);

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">الأدعية</h2>
          <p className="muted-text">مساحة هادئة لقراءة الأدعية القرآنية والنبوية والشخصية.</p>
        </div>
        <div className="toolbar">
          {filteredDuas.length > 0 && (
            <button
              type="button"
              className="btn btn-soft"
              onClick={() =>
                onOpenReading({
                  progressId: `duas:${selectedCategory}`,
                  contextType: 'category',
                  contextId: selectedCategory,
                  contextTitle: 'قراءة الأدعية',
                  items: filteredDuas,
                  initialIndex: 0,
                  initialMode: 'sequential'
                })
              }
            >
              <BookOpen size={16} />
              <span>وضع القراءة</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
          >
            <Plus size={18} />
            <span>إضافة دعاء</span>
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في الأدعية أو المصادر أو الملاحظات..."
          />
        </div>
        <button
          type="button"
          className={`btn btn-soft ${favoritesOnly ? 'is-active-filter' : ''}`}
          onClick={() => setFavoritesOnly((p) => !p)}
        >
          <Star size={16} fill={favoritesOnly ? 'currentColor' : 'none'} />
          <span>المفضلة</span>
        </button>
      </div>

      <div className="chips-scroll" role="tablist" aria-label="تصنيفات الأدعية">
        <button
          type="button"
          className={`chip ${selectedCategory === 'all' ? 'is-selected' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          الكل
        </button>
        {duaCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`chip ${selectedCategory === cat.id ? 'is-selected' : ''}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filteredDuas.length === 0 ? (
        <div className="empty-state">
          <p>لا توجد أدعية مطابقة لبحثك الحالي.</p>
        </div>
      ) : (
        <div className="duas-list">
          {filteredDuas.map((item, idx) => (
            <DuaCard
              key={item.id}
              item={item}
              category={categories.find((c) => c.id === item.categoryId)}
              onEdit={(it) => {
                setEditingItem(it);
                setModalOpen(true);
              }}
              onDelete={(it) => setDeletingItem(it)}
              onToggleFavorite={(it) =>
                upsertItem({ ...it, isFavorite: !it.isFavorite, updatedAt: Date.now() })
              }
              onTapOptionalCounter={(it) => tapItem(it)}
              onResetOptionalCounter={(it) => resetItemCounter(it)}
              onMoveUp={() => moveItemOrder(item.id, 'up', filteredIds)}
              onMoveDown={() => moveItemOrder(item.id, 'down', filteredIds)}
              canMoveUp={idx > 0}
              canMoveDown={idx < filteredDuas.length - 1}
            />
          ))}
        </div>
      )}

      <ItemModal
        open={modalOpen}
        initialItem={editingItem}
        defaultType="dua"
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
        message="هل تريد نقل هذا الدعاء إلى سلة المحذوفات؟ يمكنك استعادته من الإعدادات."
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

import React, { useMemo, useState } from 'react';
import { BookOpen, Plus, Search, Star } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { LibraryItem } from '../types/models';
import { DhikrCard } from '../components/DhikrCard';
import { ItemModal } from '../components/ItemModal';
import { ConfirmModal } from '../components/ConfirmModal';
import type { ReadingSessionRequest } from '../components/ReadingModeModal';

interface AdhkarPageProps {
  onOpenReading: (req: ReadingSessionRequest) => void;
}

export const AdhkarPage: React.FC<AdhkarPageProps> = ({ onOpenReading }) => {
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

  const dhikrCategories = useMemo(
    () => categories.filter((c) => c.type === 'dhikr' && !hiddenSet.has(c.id)),
    [categories, hiddenSet]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => i.type === 'dhikr' && !hiddenSet.has(i.categoryId))
      .filter((i) => (selectedCategory === 'all' ? true : i.categoryId === selectedCategory))
      .filter((i) => (favoritesOnly ? i.isFavorite : true))
      .filter((i) =>
        q ? i.text.toLowerCase().includes(q) || i.source.toLowerCase().includes(q) : true
      )
      .sort((a, b) => a.order - b.order);
  }, [items, hiddenSet, selectedCategory, favoritesOnly, search]);

  const filteredIds = filteredItems.map((i) => i.id);
  const currentCatName =
    selectedCategory === 'all'
      ? 'جميع الأذكار'
      : dhikrCategories.find((c) => c.id === selectedCategory)?.name ?? 'الأذكار';

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">الأذكار</h2>
          <p className="muted-text">اضغط على أي مكان في البطاقة للعدّ (+1)، أو افتح وضع القراءة المتتابعة.</p>
        </div>
        <div className="toolbar">
          {filteredItems.length > 0 && (
            <button
              type="button"
              className="btn btn-soft"
              onClick={() =>
                onOpenReading({
                  progressId: `cat:${selectedCategory}`,
                  contextType: 'category',
                  contextId: selectedCategory,
                  contextTitle: currentCatName,
                  items: filteredItems,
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
            <span>إضافة ذكر</span>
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
            placeholder="ابحث في الأذكار أو المصادر..."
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

      <div className="chips-scroll" role="tablist" aria-label="تصنيفات الأذكار">
        <button
          type="button"
          className={`chip ${selectedCategory === 'all' ? 'is-selected' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          الكل
        </button>
        {dhikrCategories.map((cat) => (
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

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          <p>لا توجد أذكار مطابقة لبحثك الحالي.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredItems.map((item, idx) => (
            <DhikrCard
              key={item.id}
              item={item}
              category={categories.find((c) => c.id === item.categoryId)}
              onTap={(it) => tapItem(it)}
              onReset={(it) => resetItemCounter(it)}
              onEdit={(it) => {
                setEditingItem(it);
                setModalOpen(true);
              }}
              onDelete={(it) => setDeletingItem(it)}
              onToggleFavorite={(it) =>
                upsertItem({ ...it, isFavorite: !it.isFavorite, updatedAt: Date.now() })
              }
              onMoveUp={() => moveItemOrder(item.id, 'up', filteredIds)}
              onMoveDown={() => moveItemOrder(item.id, 'down', filteredIds)}
              canMoveUp={idx > 0}
              canMoveDown={idx < filteredItems.length - 1}
            />
          ))}
        </div>
      )}

      <ItemModal
        open={modalOpen}
        initialItem={editingItem}
        defaultType="dhikr"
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
        message="هل تريد نقل هذا الذكر إلى سلة المحذوفات؟ سيظل سجله التاريخي محفوظًا ويمكنك استعادته من الإعدادات."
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

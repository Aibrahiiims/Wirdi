import React, { useState } from 'react';
import { ArrowRight, BookOpen, Copy, Plus, RotateCcw } from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import type { LibraryItem, Wird } from '../types/models';
import { WirdCard } from '../components/WirdCard';
import { DhikrCard } from '../components/DhikrCard';
import { WirdModal } from '../components/WirdModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { ItemModal } from '../components/ItemModal';
import type { ReadingSessionRequest } from '../components/ReadingModeModal';

interface WirdsPageProps {
  activeWirdId: string | null;
  onSelectWirdSession: (wirdId: string | null) => void;
  onOpenReading: (req: ReadingSessionRequest) => void;
}

export const WirdsPage: React.FC<WirdsPageProps> = ({
  activeWirdId,
  onSelectWirdSession,
  onOpenReading
}) => {
  const {
    wirds,
    items,
    categories,
    folders,
    tapItem,
    resetItemCounter,
    resetWirdCounters,
    upsertWird,
    duplicateWird,
    removeWird,
    upsertItem,
    softDeleteItem
  } = useAppData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWird, setEditingWird] = useState<Wird | null>(null);
  const [confirmDeleteWird, setConfirmDeleteWird] = useState<Wird | null>(null);
  const [confirmResetWird, setConfirmResetWird] = useState<Wird | null>(null);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);

  const activeWird = activeWirdId ? wirds.find((w) => w.id === activeWirdId) ?? null : null;

  if (activeWird) {
    const wirdItems = activeWird.itemIds
      .map((id) => items.find((i) => i.id === id))
      .filter((i): i is LibraryItem => Boolean(i));

    const totalCurrent = wirdItems.reduce((sum, i) => sum + i.currentCount, 0);

    return (
      <div className="page-stack">
        <div className="session-header">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onSelectWirdSession(null)}
          >
            <ArrowRight size={16} />
            <span>العودة للأوراد</span>
          </button>

          <div className="toolbar">
            {wirdItems.length > 0 && (
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() =>
                  onOpenReading({
                    progressId: `wird:${activeWird.id}`,
                    contextType: 'wird',
                    contextId: activeWird.id,
                    contextTitle: activeWird.title,
                    items: wirdItems,
                    initialIndex: 0,
                    initialMode: 'sequential'
                  })
                }
              >
                <BookOpen size={15} />
                <span>وضع القراءة</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => duplicateWird(activeWird)}
            >
              <Copy size={15} />
              <span>نسخ الورد</span>
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setConfirmResetWird(activeWird)}
            >
              <RotateCcw size={15} />
              <span>تصفير الورد</span>
            </button>
          </div>
        </div>

        <div className="wird-session-banner">
          <div>
            <h2>{activeWird.title}</h2>
            {activeWird.description && <p className="muted-text">{activeWird.description}</p>}
          </div>
          <div className="wird-session-total">
            <span>المجموع الحالي</span>
            <strong>{totalCurrent}</strong>
            {activeWird.goal ? <small>الهدف: {activeWird.goal}</small> : null}
          </div>
        </div>

        <div className="cards-grid">
          {wirdItems.map((item) => (
            <DhikrCard
              key={item.id}
              item={item}
              category={categories.find((c) => c.id === item.categoryId)}
              onTap={(it) => tapItem(it, activeWird)}
              onReset={(it) => resetItemCounter(it)}
              onEdit={(it) => setEditingItem(it)}
              onDelete={(it) => softDeleteItem(it)}
              onToggleFavorite={(it) =>
                upsertItem({ ...it, isFavorite: !it.isFavorite, updatedAt: Date.now() })
              }
            />
          ))}
        </div>

        <ItemModal
          open={Boolean(editingItem)}
          initialItem={editingItem}
          defaultType="dhikr"
          categories={categories}
          folders={folders}
          nextOrder={items.length + 1}
          onSave={upsertItem}
          onClose={() => setEditingItem(null)}
        />

        <ConfirmModal
          open={Boolean(confirmResetWird)}
          title="تصفير عدادات الورد"
          message={`هل تريد تصفير العدادات الحالية لعناصر "${confirmResetWird?.title}"؟ لن يُحذف أي شيء من السجل التاريخي.`}
          confirmLabel="تصفير"
          onConfirm={async () => {
            if (confirmResetWird) await resetWirdCounters(confirmResetWird);
            setConfirmResetWird(null);
          }}
          onCancel={() => setConfirmResetWird(null)}
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header-row">
        <div>
          <h2 className="page-title">الأوراد</h2>
          <p className="muted-text">نظّم مجموعات الأذكار الخاصة بك وابدأ جلسة مركزة أو قراءة متتابعة.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingWird(null);
            setModalOpen(true);
          }}
        >
          <Plus size={18} />
          <span>ورد جديد</span>
        </button>
      </div>

      {wirds.length === 0 ? (
        <div className="empty-state">
          <p>لا توجد أوراد بعد. أنشئ وردك الأول واختر الأذكار والأدعية التي تناسبك.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingWird(null);
              setModalOpen(true);
            }}
          >
            <Plus size={18} />
            <span>إنشاء ورد</span>
          </button>
        </div>
      ) : (
        <div className="wirds-grid">
          {wirds.map((wird) => (
            <WirdCard
              key={wird.id}
              wird={wird}
              items={items}
              onStartSession={(w) => onSelectWirdSession(w.id)}
              onEdit={(w) => {
                setEditingWird(w);
                setModalOpen(true);
              }}
              onReset={(w) => setConfirmResetWird(w)}
              onDelete={(w) => setConfirmDeleteWird(w)}
            />
          ))}
        </div>
      )}

      <WirdModal
        open={modalOpen}
        initialWird={editingWird}
        allItems={items}
        nextOrder={wirds.length + 1}
        onSave={upsertWird}
        onClose={() => {
          setModalOpen(false);
          setEditingWird(null);
        }}
      />

      <ConfirmModal
        open={Boolean(confirmResetWird)}
        title="تصفير عدادات الورد"
        message={`هل تريد تصفير العدادات الحالية لعناصر "${confirmResetWird?.title}"؟ السجل التاريخي سيبقى محفوظًا.`}
        confirmLabel="تصفير"
        onConfirm={async () => {
          if (confirmResetWird) await resetWirdCounters(confirmResetWird);
          setConfirmResetWird(null);
        }}
        onCancel={() => setConfirmResetWird(null)}
      />

      <ConfirmModal
        open={Boolean(confirmDeleteWird)}
        title="حذف الورد"
        message={`هل تريد حذف "${confirmDeleteWird?.title}"؟ لن تُحذف الأذكار الأصلية أو السجل التاريخي.`}
        confirmLabel="حذف"
        danger
        onConfirm={async () => {
          if (confirmDeleteWird) await removeWird(confirmDeleteWird.id);
          setConfirmDeleteWird(null);
        }}
        onCancel={() => setConfirmDeleteWird(null)}
      />
    </div>
  );
};

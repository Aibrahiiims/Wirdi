import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  WifiOff
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAppData } from '../contexts/AppDataContext';
import type { FontSizeOption, ItemType, ThemeMode, WirdiBackupPayload } from '../types/models';
import { generateUniqueId } from '../utils/counterEngine';
import { validateBackupJson } from '../utils/backup';
import { ConfirmModal } from '../components/ConfirmModal';

const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const SettingsPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const {
    settings,
    categories,
    trashedItems,
    reminders,
    updateSettings,
    upsertCategory,
    removeCategory,
    restoreItem,
    removeItemPermanently,
    upsertReminder,
    removeReminder,
    exportBackup,
    importBackup
  } = useAppData();

  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<ItemType>('dhikr');
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('06:00');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pendingBackup, setPendingBackup] = useState<WirdiBackupPayload | null>(null);
  const [importMode, setImportMode] = useState<'merge_preserve_history' | 'replace_library_keep_history'>('merge_preserve_history');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const now = Date.now();
    await upsertCategory({
      id: generateUniqueId('cat'),
      name: newCatName.trim(),
      type: newCatType,
      color: newCatType === 'dhikr' ? '#15803d' : '#b45309',
      order: categories.length + 1,
      isDefault: false,
      createdAt: now,
      updatedAt: now
    });
    setNewCatName('');
    setStatusMsg('تمت إضافة التصنيف وحفظه سحابيًا.');
  };

  const toggleHideCategory = async (catId: string) => {
    const hidden = new Set(settings.hiddenCategoryIds);
    if (hidden.has(catId)) hidden.delete(catId);
    else hidden.add(catId);
    await updateSettings({ hiddenCategoryIds: Array.from(hidden) });
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    const now = Date.now();
    await upsertReminder({
      id: generateUniqueId('rem'),
      title: remTitle.trim(),
      time: remTime,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      targetType: 'general',
      createdAt: now,
      updatedAt: now
    });
    setRemTitle('');
    setStatusMsg('تم حفظ التذكير.');
  };

  const handleExport = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const payload = await exportBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wirdi-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('تم تصدير النسخة الاحتياطية بنجاح.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تصدير النسخة الاحتياطية.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const validation = validateBackupJson(text);
    if (!validation.valid) {
      setErrorMsg(validation.error);
      e.target.value = '';
      return;
    }
    setPendingBackup(validation.payload);
    e.target.value = '';
  };

  const confirmImport = async () => {
    if (!pendingBackup) return;
    try {
      await importBackup(pendingBackup, importMode);
      setStatusMsg('تم استيراد النسخة الاحتياطية بنجاح مع الحفاظ على السجل التاريخي.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر استيراد النسخة الاحتياطية.');
    } finally {
      setPendingBackup(null);
    }
  };

  return (
    <div className="page-stack">
      <h2 className="page-title">الإعدادات</h2>

      {statusMsg && <div className="success-banner">{statusMsg}</div>}
      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      <section className="panel">
        <h3>المظهر والقراءة</h3>
        <div className="settings-grid">
          <div className="form-field">
            <label htmlFor="theme-select">المظهر</label>
            <select
              id="theme-select"
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}
            >
              <option value="system">تلقائي (حسب الجهاز)</option>
              <option value="light">الوضع الفاتح</option>
              <option value="dark">الوضع الداكن</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="font-select">حجم الخط</label>
            <select
              id="font-select"
              value={settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: e.target.value as FontSizeOption })}
            >
              <option value="sm">صغير</option>
              <option value="md">متوسط</option>
              <option value="lg">كبير</option>
              <option value="xl">كبير جدًا</option>
            </select>
          </div>
        </div>
      </section>

      <section className="panel">
        <h3>العدّ والجلسات</h3>
        <div className="settings-stack">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={settings.vibrationEnabled}
              onChange={(e) => updateSettings({ vibrationEnabled: e.target.checked })}
            />
            <span>تفعيل الاهتزاز الخفيف عند العدّ (على الأجهزة الداعمة)</span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={settings.showGoalsOnDashboard}
              onChange={(e) => updateSettings({ showGoalsOnDashboard: e.target.checked })}
            />
            <span>عرض الأهداف النشطة في الصفحة الرئيسية</span>
          </label>

          <div className="form-field">
            <label htmlFor="session-gap">مدة الخمول لبدء جلسة جديدة (بالدقائق)</label>
            <select
              id="session-gap"
              value={settings.sessionGapMinutes}
              onChange={(e) => updateSettings({ sessionGapMinutes: Number(e.target.value) })}
            >
              <option value={10}>10 دقائق</option>
              <option value={15}>15 دقيقة</option>
              <option value={30}>30 دقيقة (الافتراضي)</option>
              <option value={45}>45 دقيقة</option>
              <option value={60}>60 دقيقة</option>
            </select>
          </div>
        </div>
      </section>

      {/* التذكيرات */}
      <section className="panel">
        <h3>
          <Bell size={17} className="inline-icon" />
          <span>التذكيرات الشخصية</span>
        </h3>
        <p className="muted-text">
          تنبيهات المتصفح/PWA تعمل عند منح إذن الإشعارات وأثناء عمل التطبيق أو في الخلفية المدعومة من المتصفح (بعض المتصفحات قد توقف التنبيهات المحلية عند إغلاق التطبيق تمامًا دون خادم دفع).
        </p>

        <form onSubmit={handleAddReminder} className="inline-form">
          <input
            type="text"
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            placeholder="مثال: أذكار الصباح أو ورد المساء..."
          />
          <input
            type="time"
            value={remTime}
            onChange={(e) => setRemTime(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={16} />
            <span>إضافة تذكير</span>
          </button>
        </form>

        {reminders.length > 0 && (
          <ul className="category-manage-list">
            {reminders.map((rem) => (
              <li key={rem.id} className="category-manage-row">
                <div>
                  <strong>{rem.title}</strong>
                  <span className="muted-text"> — {rem.time} ({rem.daysOfWeek.length === 7 ? 'يوميًا' : rem.daysOfWeek.map((d) => WEEKDAYS_AR[d]).join('، ')})</span>
                </div>
                <div className="card-actions">
                  <input
                    type="checkbox"
                    checked={rem.enabled}
                    onChange={() =>
                      upsertReminder({ ...rem, enabled: !rem.enabled, updatedAt: Date.now() })
                    }
                  />
                  <button
                    type="button"
                    className="btn-icon danger-text"
                    onClick={() => removeReminder(rem.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* التصنيفات وإخفاء غير المستخدم */}
      <section className="panel">
        <h3>إدارة التصنيفات (إنشاء / إخفاء / حذف)</h3>
        <form onSubmit={handleAddCategory} className="inline-form">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="اسم التصنيف الجديد..."
          />
          <select
            value={newCatType}
            onChange={(e) => setNewCatType(e.target.value as ItemType)}
          >
            <option value="dhikr">أذكار</option>
            <option value="dua">أدعية</option>
            <option value="note">ملاحظات</option>
            <option value="list">قوائم</option>
          </select>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} />
            <span>إضافة</span>
          </button>
        </form>

        <ul className="category-manage-list">
          {categories.map((cat) => {
            const isHidden = settings.hiddenCategoryIds.includes(cat.id);
            return (
              <li key={cat.id} className="category-manage-row">
                <span className={isHidden ? 'muted-text' : ''}>
                  {cat.name} {isHidden ? '(مخفي)' : ''}
                </span>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn-icon"
                    title={isHidden ? 'إظهار التصنيف' : 'إخفاء التصنيف دون حذفه'}
                    onClick={() => toggleHideCategory(cat.id)}
                  >
                    {isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger-text"
                    title="حذف التصنيف"
                    onClick={() => removeCategory(cat.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* سلة المحذوفات الداخلية */}
      <section className="panel">
        <h3>سلة المحذوفات ({trashedItems.length})</h3>
        {trashedItems.length === 0 ? (
          <p className="muted-text">لا توجد عناصر محذوفة حاليًا.</p>
        ) : (
          <ul className="category-manage-list">
            {trashedItems.map((it) => (
              <li key={it.id} className="category-manage-row">
                <span className="pick-text">{it.title || it.text.slice(0, 70)}</span>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => restoreItem(it)}
                  >
                    <RotateCcw size={14} />
                    <span>استعادة</span>
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger-text"
                    title="حذف نهائي"
                    onClick={() => removeItemPermanently(it.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* النسخ الاحتياطي */}
      <section className="panel">
        <h3>النسخ الاحتياطي والاستيراد (JSON)</h3>
        <div className="backup-actions">
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            <Download size={16} />
            <span>تصدير نسخة احتياطية</span>
          </button>

          <button
            type="button"
            className="btn btn-soft"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} />
            <span>استيراد نسخة احتياطية</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleFileChange}
          />
        </div>
      </section>

      {/* توضيح العمل دون إنترنت */}
      <section className="panel">
        <h3>
          <WifiOff size={17} className="inline-icon" />
          <span>العمل دون إنترنت (PWA)</span>
        </h3>
        <ul className="simple-list">
          <li>يعمل دون إنترنت: تصفح مكتبتك المحمّلة، القراءة المتتابعة، العدّ اليومي، وحفظ التغييرات محليًا للمزامنة فور عودة الاتصال.</li>
          <li>يتطلب إنترنت: تسجيل الدخول بحساب Google لأول مرة والمزامنة السحابية بين أجهزتك.</li>
        </ul>
      </section>

      {/* الحساب */}
      <section className="panel">
        <h3>الحساب</h3>
        <div className="account-row">
          <div>
            <strong>{user?.displayName || 'مستخدم وِردي'}</strong>
            <p className="muted-text">{user?.email}</p>
          </div>
          <button type="button" className="btn btn-danger" onClick={signOut}>
            <LogOut size={16} />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(pendingBackup)}
        title="تأكيد استيراد النسخة الاحتياطية"
        message={`تم التحقق من الملف: يحتوي على ${pendingBackup?.items.length ?? 0} عنصرًا و${pendingBackup?.wirds.length ?? 0} وردًا و${pendingBackup?.sessions.length ?? 0} جلسة.`}
        confirmLabel={
          importMode === 'merge_preserve_history'
            ? 'دمج مع الاحتفاظ بالبيانات الحالية'
            : 'استبدال المكتبة مع حفظ السجل'
        }
        onConfirm={confirmImport}
        onCancel={() => setPendingBackup(null)}
      />

      {pendingBackup && (
        <div className="import-mode-floating">
          <label className="checkbox-row">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'merge_preserve_history'}
              onChange={() => setImportMode('merge_preserve_history')}
            />
            <span>دمج العناصر والاحتفاظ بالسجل الحالي</span>
          </label>
          <label className="checkbox-row">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'replace_library_keep_history'}
              onChange={() => setImportMode('replace_library_keep_history')}
            />
            <span>استبدال المكتبة الحالية مع إبقاء السجل التاريخي</span>
          </label>
        </div>
      )}
    </div>
  );
};

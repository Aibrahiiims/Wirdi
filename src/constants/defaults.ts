import type { Category, LibraryItem, UserSettings } from '../types/models';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  fontSize: 'md',
  readingLineHeight: 2.0,
  vibrationEnabled: true,
  sessionGapMinutes: 30,
  showGoalsOnDashboard: true,
  hiddenCategoryIds: [],
  updatedAt: 0
};

export const DEFAULT_DHIKR_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  { id: 'cat-sabah', name: 'أذكار الصباح', type: 'dhikr', color: '#047857', order: 1, isDefault: true },
  { id: 'cat-masa', name: 'أذكار المساء', type: 'dhikr', color: '#1e40af', order: 2, isDefault: true },
  { id: 'cat-salah', name: 'أذكار بعد الصلاة', type: 'dhikr', color: '#0e7490', order: 3, isDefault: true },
  { id: 'cat-nawm', name: 'أذكار النوم', type: 'dhikr', color: '#3730a3', order: 4, isDefault: true },
  { id: 'cat-istiqaz', name: 'أذكار الاستيقاظ', type: 'dhikr', color: '#0f766e', order: 5, isDefault: true },
  { id: 'cat-tasbih', name: 'التسبيح', type: 'dhikr', color: '#15803d', order: 6, isDefault: true },
  { id: 'cat-tahmid', name: 'التحميد', type: 'dhikr', color: '#0f766e', order: 7, isDefault: true },
  { id: 'cat-tahlil', name: 'التهليل', type: 'dhikr', color: '#0369a1', order: 8, isDefault: true },
  { id: 'cat-takbir', name: 'التكبير', type: 'dhikr', color: '#4338ca', order: 9, isDefault: true },
  { id: 'cat-istighfar', name: 'الاستغفار', type: 'dhikr', color: '#6d28d9', order: 10, isDefault: true },
  { id: 'cat-salawat', name: 'الصلاة على النبي ﷺ', type: 'dhikr', color: '#b45309', order: 11, isDefault: true },
  { id: 'cat-general-dhikr', name: 'أذكار متنوعة', type: 'dhikr', color: '#475569', order: 12, isDefault: true }
];

export const DEFAULT_DUA_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  { id: 'cat-dua-quran', name: 'الأدعية القرآنية', type: 'dua', color: '#15803d', order: 1, isDefault: true },
  { id: 'cat-dua-nabawi', name: 'الأدعية النبوية', type: 'dua', color: '#b45309', order: 2, isDefault: true },
  { id: 'cat-dua-personal', name: 'الأدعية الشخصية', type: 'dua', color: '#64748b', order: 3, isDefault: true },
  { id: 'cat-dua-general', name: 'أدعية عامة', type: 'dua', color: '#0f766e', order: 4, isDefault: true }
];

export const DEFAULT_LIBRARY_CATEGORIES: Omit<Category, 'createdAt' | 'updatedAt'>[] = [
  { id: 'cat-notes', name: 'ملاحظات خاصة', type: 'note', color: '#6d28d9', order: 1, isDefault: true },
  { id: 'cat-lists', name: 'قوائم تعبدية', type: 'list', color: '#0369a1', order: 2, isDefault: true }
];

export const STARTER_ITEMS: Omit<LibraryItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'starter-subhanallah',
    type: 'dhikr',
    text: 'سُبْحَانَ اللَّهِ',
    categoryId: 'cat-tasbih',
    currentCount: 0,
    goal: 33,
    source: 'صحيح مسلم (597) — من التسبيح دبر كل صلاة',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: true,
    enableCounter: true,
    order: 1,
    lastUsedAt: null
  },
  {
    id: 'starter-alhamdulillah',
    type: 'dhikr',
    text: 'الْحَمْدُ لِلَّهِ',
    categoryId: 'cat-tahmid',
    currentCount: 0,
    goal: 33,
    source: 'صحيح مسلم (597) — من التحميد دبر كل صلاة',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: true,
    enableCounter: true,
    order: 2,
    lastUsedAt: null
  },
  {
    id: 'starter-allahuakbar',
    type: 'dhikr',
    text: 'اللَّهُ أَكْبَرُ',
    categoryId: 'cat-takbir',
    currentCount: 0,
    goal: 33,
    source: 'صحيح مسلم (597) — من التكبير دبر كل صلاة',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: true,
    enableCounter: true,
    order: 3,
    lastUsedAt: null
  },
  {
    id: 'starter-tahlil',
    type: 'dhikr',
    text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    categoryId: 'cat-tahlil',
    currentCount: 0,
    goal: null,
    source: 'صحيح البخاري (6403) وصحيح مسلم (2691)',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'متفق عليه',
    notes: '',
    isFavorite: false,
    enableCounter: true,
    order: 4,
    lastUsedAt: null
  },
  {
    id: 'starter-istighfar',
    type: 'dhikr',
    text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    categoryId: 'cat-istighfar',
    currentCount: 0,
    goal: null,
    source: 'صحيح البخاري (6307)',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: false,
    enableCounter: true,
    order: 5,
    lastUsedAt: null
  },
  {
    id: 'starter-salawat',
    type: 'dhikr',
    text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
    categoryId: 'cat-salawat',
    currentCount: 0,
    goal: null,
    source: 'صحيح البخاري (3370) وصحيح مسلم (406)',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'متفق عليه',
    notes: '',
    isFavorite: false,
    enableCounter: true,
    order: 6,
    lastUsedAt: null
  },
  {
    id: 'starter-sabah-1',
    type: 'dhikr',
    text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    categoryId: 'cat-sabah',
    currentCount: 0,
    goal: 1,
    source: 'صحيح مسلم (2723)',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: false,
    enableCounter: true,
    order: 7,
    lastUsedAt: null
  },
  {
    id: 'starter-masa-1',
    type: 'dhikr',
    text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    categoryId: 'cat-masa',
    currentCount: 0,
    goal: 1,
    source: 'صحيح مسلم (2723)',
    sourceType: 'hadith_authentic',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: false,
    enableCounter: true,
    order: 8,
    lastUsedAt: null
  },
  {
    id: 'starter-dua-rabana',
    type: 'dua',
    text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    categoryId: 'cat-dua-quran',
    currentCount: 0,
    goal: null,
    source: 'سورة البقرة — الآية 201',
    sourceType: 'dua_quran',
    authenticityGrade: 'قرآن كريم',
    notes: '',
    isFavorite: true,
    enableCounter: false,
    order: 9,
    lastUsedAt: null
  },
  {
    id: 'starter-dua-qalb',
    type: 'dua',
    text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    categoryId: 'cat-dua-nabawi',
    currentCount: 0,
    goal: null,
    source: 'سنن الترمذي (2140)',
    sourceType: 'dua_nabawi',
    authenticityGrade: 'صحيح',
    notes: '',
    isFavorite: false,
    enableCounter: false,
    order: 10,
    lastUsedAt: null
  }
];

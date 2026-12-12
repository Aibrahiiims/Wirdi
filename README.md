# وِردي (Wirdi) — تطبيق الأذكار والأوراد والأدعية اليومية (PWA)

تطبيق ويب تقدمي (PWA) باللغة العربية (RTL) يجمع الأذكار والأوراد والأدعية اليومية في مساحة شخصية هادئة، مع تسجيل الدخول بحساب Google، والمزامنة السحابية عبر Firebase، وسجل تاريخي متكامل (يومي + جلسات + تقارير).

---

## 1. المتطلبات المسبقة

- **Node.js** (الإصدار 18 أو أحدث) و **npm**.
- حساب **Firebase** مجاني (خطة Spark تكفي للبداية).

---

## 2. إعداد مشروع Firebase

1. افتح [Firebase Console](https://console.firebase.google.com/) وأنشئ مشروعًا جديدًا.
2. فعّل **Authentication** ← **Sign-in method** ← فعّل **Google** فقط.
3. أضف النطاقات المصرح بها (Authorized domains) مثل `localhost` ونطاق النشر لاحقًا.
4. أنشئ **Cloud Firestore** (Production mode).
5. من **Project Settings** ← **Your apps** ← أضف تطبيق ويب (`Web`) وانسخ قيم `firebaseConfig`.
6. في مجلد المشروع، انسخ `.env.example` إلى `.env` وأدخل القيم:
   ```bash
   cp .env.example .env
   ```
7. انشر قواعد الأمان والفهارس لحماية بيانات كل مستخدم وعزلها:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init   # اختر Firestore و Hosting واربط مشروعك
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## 3. التشغيل المحلي والاختبار

```bash
# 1. تثبيت الحزم
npm install

# 2. تشغيل خادم التطوير المحلي
npm run dev

# 3. تشغيل الاختبارات الآلية (Vitest)
npm test
```

---

## 4. البناء والنشر (Build & Deploy)

```bash
# بناء نسخة الإنتاج مع توليد Service Worker للـ PWA
npm run build

# معاينة نسخة الإنتاج محليًا (لاختبار تثبيت PWA)
npm run preview

# النشر على Firebase Hosting
firebase deploy --only hosting
```

---

## 5. ما يعمل دون إنترنت وما يتطلب إنترنت

- **يعمل دون إنترنت (Offline)**:
  - فتح واجهة التطبيق المثبتة (PWA).
  - تصفح مكتبتك المحمّلة مسبقًا.
  - العدّ (+1) وتسجيل الجلسات والملخص اليومي محليًا عبر IndexedDB (Firestore Persistent Cache)، وتتم مزامنتها تلقائيًا فور عودة الاتصال.
- **يتطلب اتصالًا بالإنترنت**:
  - تسجيل الدخول بحساب Google لأول مرة.
  - المزامنة السحابية الفورية بين الأجهزة المختلفة.

---

## 6. حالة الاختبارات

- **تم اختباره آليًا**: منطق العدّ المفرد (+1)، منع التكرار، تجميع الجلسات (بفاصل 30 دقيقة افتراضيًا)، الحفاظ على السجل التاريخي عند التصفير، حساب التقارير، التحقق الصارم من ملفات النسخ الاحتياطي JSON، وبنية قواعد العزل في `firestore.rules`.
- **يتطلب بيئتك المحلية ومشروع Firebase للاختبار الحي**: `npm install` و`npm run build`، تسجيل الدخول بحساب Google، المزامنة الحية بين جهازين عبر Firestore، وتثبيت PWA على Android/Desktop.

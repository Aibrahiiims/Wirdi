import React from 'react';
import { Cloud, ShieldCheck, Smartphone, WifiOff } from 'lucide-react';
import { isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, signingIn, authError } = useAuth();
  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark brand-mark-lg">و</div>
          <h1>وِردي</h1>
          <p className="login-subtitle">
            مساحتك الشخصية الهادئة لتنظيم الأذكار والأوراد والأدعية اليومية
          </p>
        </div>

        <div className="login-features">
          <div className="feature-item">
            <Cloud size={18} />
            <span>مزامنة سحابية فورية بين الهاتف والكمبيوتر</span>
          </div>
          <div className="feature-item">
            <ShieldCheck size={18} />
            <span>حساب مستقل وبيانات خاصة بك وحدك</span>
          </div>
          <div className="feature-item">
            <Smartphone size={18} />
            <span>قابل للتثبيت كتطبيق PWA ويعمل للعدّ دون إنترنت بعد الدخول</span>
          </div>
        </div>

        {!isFirebaseConfigured && (
          <div className="error-banner" role="alert">
            إعدادات Firebase غير مكتملة. انسخ ملف <code>.env.example</code> إلى <code>.env</code> وأدخل بيانات مشروعك.
          </div>
        )}

        {isOffline && (
          <div className="warning-banner" role="status">
            <WifiOff size={16} />
            <span>تسجيل الدخول والمزامنة السحابية يتطلبان اتصالًا بالإنترنت.</span>
          </div>
        )}

        {authError && (
          <div className="error-banner" role="alert">
            {authError}
          </div>
        )}

        <button
          type="button"
          className="btn btn-google btn-full"
          disabled={signingIn || !isFirebaseConfigured || isOffline}
          onClick={signIn}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{signingIn ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول بحساب Google'}</span>
        </button>
      </div>
    </div>
  );
};

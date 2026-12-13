import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export const PwaUpdateBanner: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('SW registration error:', error);
    }
  });

  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="pwa-banner" role="status" aria-live="polite">
      {needRefresh ? (
        <>
          <span>يتوفر إصدار جديد من وِردي.</span>
          <div className="pwa-banner-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => updateServiceWorker(true)}
            >
              <RefreshCw size={14} />
              <span>تحديث الآن</span>
            </button>
            <button
              type="button"
              className="btn-icon"
              aria-label="إغلاق"
              onClick={() => setNeedRefresh(false)}
            >
              <X size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <span>التطبيق جاهز للعمل دون إنترنت (للواجهة والعدّ المحلي).</span>
          <button
            type="button"
            className="btn-icon"
            aria-label="إغلاق"
            onClick={() => setOfflineReady(false)}
          >
            <X size={16} />
          </button>
        </>
      )}
    </div>
  );
};

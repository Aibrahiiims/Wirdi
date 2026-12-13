import React from 'react';
import { Cloud, CloudOff, Loader2, AlertCircle } from 'lucide-react';
import type { SyncState } from '../types/models';

interface SyncBadgeProps {
  syncState: SyncState;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({ syncState }) => {
  const config: Record<SyncState, { label: string; icon: React.ReactNode; className: string }> = {
    synced: {
      label: 'متزامن',
      icon: <Cloud size={14} />,
      className: 'sync-badge sync-synced'
    },
    syncing: {
      label: 'جارٍ الحفظ...',
      icon: <Loader2 size={14} className="spin" />,
      className: 'sync-badge sync-syncing'
    },
    offline: {
      label: 'غير متصل (محفوظ محليًا)',
      icon: <CloudOff size={14} />,
      className: 'sync-badge sync-offline'
    },
    error: {
      label: 'تعذرت المزامنة',
      icon: <AlertCircle size={14} />,
      className: 'sync-badge sync-error'
    }
  };

  const current = config[syncState];

  return (
    <span className={current.className} title={current.label} aria-live="polite">
      {current.icon}
      <span>{current.label}</span>
    </span>
  );
};

import React from 'react';
import {
  BookHeart,
  FolderHeart,
  History,
  Home,
  Layers,
  Search,
  Settings,
  Sparkles
} from 'lucide-react';
import type { AppTab } from '../types/models';
import { useAppData } from '../contexts/AppDataContext';
import { SyncBadge } from './SyncBadge';
import { PwaUpdateBanner } from './PwaUpdateBanner';

interface LayoutProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSearch: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'الرئيسية', icon: <Home size={20} /> },
  { id: 'wirds', label: 'الأوراد', icon: <Layers size={20} /> },
  { id: 'adhkar', label: 'الأذكار', icon: <Sparkles size={20} /> },
  { id: 'duas', label: 'الأدعية', icon: <BookHeart size={20} /> },
  { id: 'library', label: 'مكتبتي', icon: <FolderHeart size={20} /> },
  { id: 'history', label: 'السجل', icon: <History size={20} /> },
  { id: 'settings', label: 'الإعدادات', icon: <Settings size={20} /> }
];

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onSelectTab,
  onOpenSearch,
  children
}) => {
  const { syncState, dataError } = useAppData();

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="التنقل الرئيسي">
        <div className="brand-header">
          <div className="brand-mark">و</div>
          <div>
            <h1 className="brand-title">وِردي</h1>
            <p className="brand-sub">الأذكار والأوراد والمكتبة</p>
          </div>
        </div>

        <button type="button" className="btn btn-soft btn-full" onClick={onOpenSearch}>
          <Search size={16} />
          <span>بحث شامل...</span>
        </button>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((nav) => (
            <button
              key={nav.id}
              type="button"
              className={`nav-item ${activeTab === nav.id ? 'is-active' : ''}`}
              onClick={() => onSelectTab(nav.id)}
            >
              {nav.icon}
              <span>{nav.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <SyncBadge syncState={syncState} />
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-header">
          <div className="mobile-brand">
            <span className="brand-mark-sm">و</span>
            <strong>وِردي</strong>
          </div>
          <div className="mobile-header-actions">
            <button
              type="button"
              className="btn-icon"
              aria-label="بحث شامل"
              onClick={onOpenSearch}
            >
              <Search size={19} />
            </button>
            <SyncBadge syncState={syncState} />
          </div>
        </header>

        <PwaUpdateBanner />

        {dataError && (
          <div className="error-banner" role="alert">
            {dataError}
          </div>
        )}

        <main className="page-container">{children}</main>
      </div>

      <nav className="bottom-nav bottom-nav-7" aria-label="التنقل السفلي">
        {NAV_ITEMS.map((nav) => (
          <button
            key={nav.id}
            type="button"
            className={`bottom-nav-item ${activeTab === nav.id ? 'is-active' : ''}`}
            onClick={() => onSelectTab(nav.id)}
          >
            {nav.icon}
            <span>{nav.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

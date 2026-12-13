import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppDataProvider, useAppData } from './contexts/AppDataContext';
import type { AppTab, LibraryItem, Wird } from './types/models';
import { Layout } from './components/Layout';
import { ReadingModeModal, type ReadingSessionRequest } from './components/ReadingModeModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { ImportLibraryModal } from './components/ImportLibraryModal';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { WirdsPage } from './pages/WirdsPage';
import { AdhkarPage } from './pages/AdhkarPage';
import { DuasPage } from './pages/DuasPage';
import { LibraryPage } from './pages/LibraryPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const AuthenticatedApp: React.FC = () => {
  const { user, loadingAuth } = useAuth();
  const { loadingData } = useAppData();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [activeWirdId, setActiveWirdId] = useState<string | null>(null);
  const [readingRequest, setReadingRequest] = useState<ReadingSessionRequest | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  if (loadingAuth) {
    return (
      <div className="splash-screen">
        <div className="brand-mark brand-mark-lg">و</div>
        <p>جارٍ التحقق من الجلسة...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const handleStartWird = (wird: Wird) => {
    setActiveWirdId(wird.id);
    setActiveTab('wirds');
  };

  const handleOpenReadingItem = (item: LibraryItem) => {
    setReadingRequest({
      progressId: `single:${item.id}`,
      contextType: 'single',
      contextId: item.id,
      contextTitle: item.title || 'قراءة',
      items: [item],
      initialIndex: 0,
      initialMode: 'single'
    });
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab !== 'wirds') setActiveWirdId(null);
      }}
      onOpenSearch={() => setSearchOpen(true)}
    >
      {loadingData ? (
        <div className="loading-panel">
          <div className="spinner" />
          <p>جارٍ تحميل مكتبتك وسجلك...</p>
        </div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <DashboardPage
              onNavigate={setActiveTab}
              onStartWird={handleStartWird}
              onOpenReading={setReadingRequest}
              onOpenImport={() => setImportOpen(true)}
            />
          )}
          {activeTab === 'wirds' && (
            <WirdsPage
              activeWirdId={activeWirdId}
              onSelectWirdSession={setActiveWirdId}
              onOpenReading={setReadingRequest}
            />
          )}
          {activeTab === 'adhkar' && <AdhkarPage onOpenReading={setReadingRequest} />}
          {activeTab === 'duas' && <DuasPage onOpenReading={setReadingRequest} />}
          {activeTab === 'library' && (
            <LibraryPage
              onOpenImport={() => setImportOpen(true)}
              onOpenReading={setReadingRequest}
            />
          )}
          {activeTab === 'history' && <HistoryPage />}
          {activeTab === 'settings' && <SettingsPage />}
        </>
      )}

      <ReadingModeModal
        request={readingRequest}
        onClose={() => setReadingRequest(null)}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenReadingItem={handleOpenReadingItem}
        onNavigateTab={setActiveTab}
        onStartWird={handleStartWird}
      />

      <ImportLibraryModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />
    </Layout>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppDataProvider>
        <AuthenticatedApp />
      </AppDataProvider>
    </AuthProvider>
  );
};

export default App;

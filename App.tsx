/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { AuthMode } from './components/AuthPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ItemDetailModal } from './components/ItemDetailModal';
import { ReportModal } from './components/ReportModal';
import { FindBackProvider, useFindBack } from './context/FindBackContext';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { ConversationPage } from './pages/ConversationPage';
import { HomePage } from './pages/HomePage';
import { ItemsDirectoryPage } from './pages/ItemsDirectoryPage';
import { RewardsPage } from './pages/RewardsPage';
import {
  AppNotification,
  ItemCategory,
  ItemReport,
  ItemType,
  NavRoute,
} from './types/findback';

function FindBackShell() {
  const { items } = useFindBack();
  const [activeRoute, setActiveRoute] = useState<NavRoute>('home');
  const [authPageMode, setAuthPageMode] = useState<AuthMode>('login');
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [directoryCategory, setDirectoryCategory] = useState<ItemCategory | 'All'>('All');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalType, setReportModalType] = useState<ItemType>('lost');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => (selectedItemId ? items.find((i) => i.id === selectedItemId) ?? null : null),
    [items, selectedItemId]
  );

  const navigateTo = (route: NavRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAuthPage = (mode: AuthMode = 'login') => {
    setAuthPageMode(mode);
    navigateTo('auth');
  };

  const openAuthModal = (mode: AuthMode = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleOpenReport = (type: ItemType) => {
    setReportModalType(type);
    setReportModalOpen(true);
  };

  const handleSelectCategory = (
    category: ItemCategory,
    targetRoute: 'lost' | 'found' = 'found'
  ) => {
    setDirectoryQuery('');
    setDirectoryCategory(category);
    navigateTo(targetRoute);
  };

  const handleSearchSubmit = (
    query: string,
    category: ItemCategory | 'All',
    scope: 'lost' | 'found'
  ) => {
    setDirectoryQuery(query);
    setDirectoryCategory(category);
    navigateTo(scope);
  };

  const handleNavChange = (route: NavRoute) => {
    if (route === 'lost' || route === 'found') {
      setDirectoryQuery('');
      setDirectoryCategory('All');
    }
    navigateTo(route);
  };

  const handleSelectItem = (item: ItemReport) => {
    setSelectedItemId(item.id);
  };

  const handleOpenConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    navigateTo('chat');
  };

  const handleOpenNotification = (notification: AppNotification) => {
    if (notification.conversationId) {
      handleOpenConversation(notification.conversationId);
      return;
    }
    if (notification.foundItemId) {
      setSelectedItemId(notification.foundItemId);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <Header
        activeRoute={activeRoute}
        onNavigate={handleNavChange}
        onOpenAuth={() => openAuthPage('login')}
        onOpenNotification={handleOpenNotification}
      />

      <main className="flex-1">
        {activeRoute === 'home' && (
          <HomePage
            onNavigate={handleNavChange}
            onSelectCategory={handleSelectCategory}
            onOpenReport={handleOpenReport}
            onSelectItem={handleSelectItem}
            onSearchSubmit={handleSearchSubmit}
          />
        )}

        {activeRoute === 'lost' && (
          <ItemsDirectoryPage
            key={`lost-${directoryCategory}-${directoryQuery}`}
            mode="lost"
            initialQuery={directoryQuery}
            initialCategory={directoryCategory}
            onOpenReport={handleOpenReport}
            onSelectItem={handleSelectItem}
          />
        )}

        {activeRoute === 'found' && (
          <ItemsDirectoryPage
            key={`found-${directoryCategory}-${directoryQuery}`}
            mode="found"
            initialQuery={directoryQuery}
            initialCategory={directoryCategory}
            onOpenReport={handleOpenReport}
            onSelectItem={handleSelectItem}
          />
        )}

        {activeRoute === 'rewards' && (
          <RewardsPage
            onOpenReport={handleOpenReport}
            onOpenAuth={() => openAuthPage('login')}
          />
        )}

        {activeRoute === 'about' && <AboutPage onOpenReport={handleOpenReport} />}

        {activeRoute === 'auth' && (
          <AuthPage initialMode={authPageMode} onNavigate={handleNavChange} />
        )}

        {activeRoute === 'account' && (
          <AccountPage
            onOpenAuth={(mode) => openAuthPage(mode)}
            onOpenReport={handleOpenReport}
            onSelectItem={handleSelectItem}
            onOpenConversation={handleOpenConversation}
          />
        )}

        {activeRoute === 'chat' && (
          <ConversationPage
            conversationId={activeConversationId}
            onNavigate={handleNavChange}
            onOpenAuth={() => openAuthPage('login')}
          />
        )}
      </main>

      <Footer
        onNavigate={handleNavChange}
        onOpenReport={handleOpenReport}
        onOpenAuth={() => openAuthPage('login')}
      />

      <ReportModal
        isOpen={reportModalOpen}
        initialType={reportModalType}
        onClose={() => setReportModalOpen(false)}
        onRequireAuth={() => openAuthModal('login')}
        onSuccess={(publishedType) => {
          setDirectoryQuery('');
          setDirectoryCategory('All');
          setActiveRoute(publishedType);
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItemId(null)}
        onRequireAuth={() => openAuthModal('login')}
        onOpenConversation={handleOpenConversation}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FindBackProvider>
        <FindBackShell />
      </FindBackProvider>
    </ErrorBoundary>
  );
}

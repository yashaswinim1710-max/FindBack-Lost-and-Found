import { useState } from 'react';
import { Bell, CheckCheck, Menu, X } from 'lucide-react';
import { useFindBack } from '../context/FindBackContext';
import { AppNotification, NavRoute } from '../types/findback';

interface HeaderProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenAuth: () => void;
  onOpenNotification: (notification: AppNotification) => void;
}

const NAV_LINKS: { route: NavRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'lost', label: 'Lost Items' },
  { route: 'found', label: 'Found Items' },
  { route: 'rewards', label: 'Rewards' },
  { route: 'about', label: 'About' },
];

export function Header({
  activeRoute,
  onNavigate,
  onOpenAuth,
  onOpenNotification,
}: HeaderProps) {
  const {
    user,
    userProfile,
    samaritanProfile,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useFindBack();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleNavClick = (route: NavRoute) => {
    setNotifOpen(false);
    onNavigate(route);
    setMobileOpen(false);
  };

  const handleNotificationClick = async (n: AppNotification) => {
    setNotifOpen(false);
    setMobileOpen(false);
    if (!n.read) {
      await markNotificationRead(n.id);
    }
    onOpenNotification(n);
  };

  const firstName =
    userProfile?.displayName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    'Account';
  const points = userProfile?.rewardBalance ?? samaritanProfile?.points ?? 0;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-xl font-extrabold tracking-tight text-[#0F2138] hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded"
        >
          FindBack
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleNavClick(link.route)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded ${
                  isActive
                    ? 'text-[#0F2138] font-semibold'
                    : 'text-slate-600 hover:text-[#0F2138]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#0D9488] transition-transform duration-150 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notifications (when signed in) + Account/Login */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Open notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0F2138] hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D9488] text-white text-[10px] font-bold flex items-center justify-center font-mono tabular-nums">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F2138]">
                      Notifications ({notifications.length})
                    </span>
                    {unreadNotificationsCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No notifications yet. Activity on your reports and private chats will
                      appear here.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.read ? 'bg-[#0D9488]/5' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="text-xs font-bold text-[#0F2138] truncate">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-[#0D9488] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                          <p className="text-[10px] font-mono text-slate-400 mt-1">
                            {new Date(n.createdAtMs).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => handleNavClick('account')}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <span>{firstName}</span>
              <span className="font-mono text-xs text-teal-300 tabular-nums">
                {points} pts
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`hidden md:inline-flex items-center px-5 py-2 text-sm font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                activeRoute === 'auth'
                  ? 'bg-[#0D9488] hover:bg-[#0F766E]'
                  : 'bg-[#0F2138] hover:bg-[#183252]'
              }`}
            >
              Login
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#0F2138] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => {
            const isActive = activeRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleNavClick(link.route)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-100 text-[#0F2138] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F2138]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <div className="pt-3 border-t border-slate-100">
            {user ? (
              <button
                type="button"
                onClick={() => handleNavClick('account')}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2138] rounded-lg cursor-pointer"
              >
                My Reports &amp; Account ({firstName})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F2138] rounded-lg cursor-pointer"
              >
                Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

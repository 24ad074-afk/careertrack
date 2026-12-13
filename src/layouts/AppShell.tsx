import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  FiBarChart2,
  FiBell,
  FiBriefcase,
  FiCalendar,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiPlus,
  FiPlusCircle,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import type { Reminder } from '../types';
import { formatDisplayDateTime } from '../utils/formatters';

const AVATAR_URL = '/src/assets/images/avatar_candidate_profile_1797073262245.jpg';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: FiGrid },
  { to: '/applications', label: 'My Applications', icon: FiBriefcase },
  { to: '/applications/new', label: 'Add Application', icon: FiPlusCircle },
  { to: '/interviews', label: 'Interview Tracker', icon: FiCalendar },
  { to: '/analytics', label: 'Analytics', icon: FiBarChart2 },
  { to: '/reminders', label: 'Reminders', icon: FiBell },
  { to: '/profile', label: 'Profile Settings', icon: FiUser },
];

const getPageTitle = (pathname: string): string => {
  if (pathname.startsWith('/applications/new')) return 'Add Application';
  if (pathname.includes('/edit')) return 'Edit Application';
  if (pathname.startsWith('/applications')) return 'My Applications';
  if (pathname.startsWith('/interviews')) return 'Interview Tracker';
  if (pathname.startsWith('/analytics')) return 'Smart Application Insights';
  if (pathname.startsWith('/reminders')) return 'Reminders & Notifications';
  if (pathname.startsWith('/profile')) return 'Profile Settings';
  return 'Dashboard';
};

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingReminders, setPendingReminders] = useState<Reminder[]>([]);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api
      .get<{ reminders: Reminder[] }>('/reminders')
      .then((res) => {
        if (!active) return;
        const upcoming = res.data.reminders.filter((r) => !r.isCompleted);
        setPendingReminders(upcoming.slice(0, 5));
      })
      .catch(() => {
        // Silent fallback in header popover
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-150 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <Link
            to="/dashboard"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CareerTrack
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
            aria-label="Close navigation menu"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary Sidebar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/applications'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <div className="flex items-center gap-3 mb-3">
            {!avatarError ? (
              <img
                src={AVATAR_URL}
                alt={user?.name || 'Candidate profile'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                {user?.name?.charAt(0).toUpperCase() || 'C'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 transition-colors whitespace-nowrap"
          >
            <FiLogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open navigation menu"
            >
              <FiMenu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">Workspace</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle upcoming reminders"
                className="relative p-2 rounded-md border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
              >
                <FiBell className="w-4 h-4" />
                {pendingReminders.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-mono-tabular font-semibold flex items-center justify-center">
                    {pendingReminders.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg z-30">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">
                      Upcoming Reminders
                    </span>
                    <Link
                      to="/reminders"
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {pendingReminders.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-slate-500 text-center">
                        No pending reminders scheduled.
                      </p>
                    ) : (
                      pendingReminders.map((rem) => (
                        <div key={rem._id} className="px-4 py-3 hover:bg-slate-50">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {rem.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 font-mono-tabular">
                            {rem.reminderType} · {formatDisplayDateTime(rem.reminderDate)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/applications/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-900 text-white text-xs sm:text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FiPlus className="w-4 h-4 shrink-0" />
              <span>Add Application</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

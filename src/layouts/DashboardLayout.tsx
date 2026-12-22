import React, { Suspense, useEffect, useRef, useState } from 'react';
import { PageSkeleton } from '../components/Skeleton';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  UserCircle,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  UserCog,
  BarChart3,
  Bell,
  FilePlus2,
  ListChecks,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

interface DashboardLayoutProps {
  role: UserRole;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ role }) => {
  const { session, logout, applications, drivers, dailyEntries, loaded } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen && !notifOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === 'Escape') {
          setMenuOpen(false);
          setNotifOpen(false);
        }
        return;
      }
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
      if (!notifRef.current?.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen, notifOpen]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);


  const isSuperAdmin = role === 'super-admin';
  const isRegAdmin = role === 'registration-admin';
  const openAppsList = applications.filter((a) => a.status === 'In Progress');
  const openApplications = openAppsList.length;
  // Admin: drivers who have not sent today's entry yet
  const todayKey = new Date().toLocaleDateString('en-CA');
  const reportedToday = new Set(dailyEntries.filter((e) => e.date === todayKey).map((e) => e.driverId));
  const notReportedDrivers = drivers.filter((d) => d.appRegistered && d.status === 'Active' && !reportedToday.has(d.id));
  const notReportedToday = notReportedDrivers.length;
  const roleTitle = isSuperAdmin ? 'Super Admin' : isRegAdmin ? 'Registration Admin' : 'Admin';
  const bellCount = isSuperAdmin || isRegAdmin ? openApplications : notReportedToday;
  const bellTitle = isSuperAdmin || isRegAdmin ? 'Applications in progress' : 'Drivers not reported today';
  const basePath = isSuperAdmin ? '/super-admin' : isRegAdmin ? '/registration' : '/admin';

  const adminNav = [
    {
      label: 'Dashboard',
      to: '/admin/dashboard',
      icon: LayoutDashboard,
      badge: notReportedToday > 0 ? notReportedToday : undefined,
    },
    { label: 'Driver Management', to: '/admin/drivers', icon: Users },
    { label: 'Reports', to: '/admin/reports', icon: FileSpreadsheet },
    { label: 'Profile', to: '/admin/profile', icon: UserCircle },
  ];

  const superAdminNav = [
    { label: 'Dashboard', to: '/super-admin/dashboard', icon: LayoutDashboard },
    { label: 'Driver Management', to: '/super-admin/drivers', icon: Users },
    {
      label: 'Driver & App Status',
      to: '/super-admin/status',
      icon: ListChecks,
      badge: openApplications > 0 ? openApplications : undefined,
    },
    { label: 'Reports', to: '/super-admin/reports', icon: BarChart3 },
    { label: 'Admin Accounts', to: '/super-admin/admins', icon: UserCog },
    { label: 'Profile', to: '/super-admin/profile', icon: UserCircle },
  ];

  const registrationNav = [
    { label: 'Dashboard', to: '/registration/dashboard', icon: LayoutDashboard },
    { label: 'New Application', to: '/registration/applications/new', icon: FilePlus2 },
    {
      label: 'Applications',
      to: '/registration/applications',
      icon: ListChecks,
      badge: openApplications > 0 ? openApplications : undefined,
    },
    { label: 'Registered Drivers', to: '/registration/drivers', icon: Users },
    { label: 'Profile', to: '/registration/profile', icon: UserCircle },
  ];

  const navItems = isSuperAdmin ? superAdminNav : isRegAdmin ? registrationNav : adminNav;

  const pageTitle =
    [...navItems]
      .sort((a, b) => b.to.length - a.to.length)
      .find((i) => location.pathname === i.to || location.pathname.startsWith(i.to + '/'))?.label ||
    (location.pathname.includes('/applications/')
      ? 'Application'
      : location.pathname.includes('/analytics/')
        ? 'Analytics'
        : 'Dashboard');
  const initials = (session?.name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  const todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const sidebarTheme = isSuperAdmin
    ? 'bg-gradient-to-b from-[#083D1C] via-[#0D642F] to-[#062912] text-emerald-50'
    : 'bg-gradient-to-b from-[#0D642F] via-[#0B5528] to-[#073619] text-emerald-50';

  const activeLinkTheme = isSuperAdmin
    ? 'bg-[#F5A614] text-slate-950 font-semibold shadow-md shadow-black/20'
    : 'bg-[#168D45] text-white font-semibold shadow-md shadow-black/20 ring-1 ring-white/15';

  const SidebarContent = ({ isMobile = false }: { isMobile?: boolean }) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col">
        {/* Brand Header */}
        <div
          className={`flex items-center border-b border-white/10 py-4 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-inner">
              <img
                src="/shishu-mandir-logo.jpg"
                alt="Shishu Mandir Logo"
                className="h-full w-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight text-white font-heading leading-tight truncate">
                  Shishu Mandir
                </h1>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-white/80 hover:bg-white/10 lg:hidden cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center rounded-xl py-3 lg:py-2.5 text-sm font-medium transition-all duration-150 ${
                    collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                  } ${
                    isActive
                      ? activeLinkTheme
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.badge !== undefined && (
                  <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5A614] px-1.5 text-[11px] font-bold text-slate-950">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="border-t border-white/10 p-3">
          <button
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`flex w-full items-center rounded-xl py-3 lg:py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-68'
        } ${sidebarTheme}`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className={`relative z-50 w-72 max-w-[85vw] flex flex-col shadow-2xl ${sidebarTheme}`}>
            <SidebarContent isMobile />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex flex-1 flex-col min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-68'
        }`}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-2 pl-2 pr-3 sm:gap-4 sm:pl-4 sm:pr-6 lg:pl-3 lg:pr-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:inline-flex cursor-pointer"
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                <Menu className="h-5 w-5" />
              </button>
              <img src="/shishu-mandir-logo.jpg" alt="" className="h-8 w-8 shrink-0 rounded-md object-contain sm:hidden" />
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold leading-tight text-slate-900 font-heading sm:text-lg">{pageTitle}</h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
              <span className="hidden text-xs font-medium text-slate-600 xl:inline-flex">
                {todayLabel}
              </span>

              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    setMenuOpen(false);
                  }}
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0D642F] transition-colors cursor-pointer"
                  title={bellTitle}
                  aria-label={bellCount > 0 ? `${bellTitle}: ${bellCount}` : bellTitle}
                  aria-haspopup="menu"
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-5 w-5" />
                  {bellCount > 0 && (
                    <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F5A614] px-1 text-[10px] font-bold text-slate-950 ring-2 ring-white">
                      {bellCount > 99 ? '99+' : bellCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">{bellTitle}</p>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                        {bellCount}
                      </span>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {isSuperAdmin || isRegAdmin ? (
                        openAppsList.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">No applications in progress.</p>
                        ) : (
                          openAppsList.map((a) => (
                            <button
                              key={a.id}
                              role="menuitem"
                              onClick={() =>
                                navigate(isSuperAdmin ? `/super-admin/applications/${a.id}` : `/registration/applications/${a.id}`)
                              }
                              className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900">{a.fullName}</p>
                                <p className="truncate text-xs text-slate-500">{a.phone}</p>
                              </div>
                              <span className="shrink-0 text-[11px] font-semibold text-[#0D642F]">In progress</span>
                            </button>
                          ))
                        )
                      ) : notReportedDrivers.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">All active drivers reported today.</p>
                      ) : (
                        notReportedDrivers.map((d) => (
                          <button
                            key={d.id}
                            role="menuitem"
                            onClick={() => navigate(`/admin/drivers/${d.id}/report`)}
                            className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-slate-50 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">{d.fullName}</p>
                              <p className="truncate text-xs text-slate-500">{d.phone}</p>
                            </div>
                            <span className="shrink-0 text-[11px] font-semibold text-rose-600">Not reported</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden h-8 w-px bg-slate-200 sm:block" />

              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center justify-center rounded-full p-0.5 hover:ring-2 hover:ring-[#168D45]/30 transition-all cursor-pointer"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Profile menu"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D642F] text-sm font-bold text-white font-heading">
                    {initials}
                  </span>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
                  >
                    <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-slate-900">{session?.name}</p>
                      <p className="truncate text-xs text-slate-500">{session?.email}</p>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0D642F] ring-1 ring-emerald-200">
                        <ShieldCheck className="h-3 w-3" /> {roleTitle}
                      </span>
                    </div>
                    <button
                      role="menuitem"
                      onClick={() => navigate(`${basePath}/profile`)}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <UserCircle className="h-4 w-4 text-slate-400" /> My profile
                    </button>
                    <button
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="h-[3px] bg-gradient-to-r from-[#0D642F] via-[#168D45] to-[#F5A614]" />
        </header>

        {/* Page Body */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
          {/* grey placeholders until the first data arrives, so numbers never flash 0 */}
          {loaded.drivers && loaded.entries && loaded.applications ? (
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          ) : (
            <PageSkeleton />
          )}
        </main>
      </div>
    </div>
  );
};

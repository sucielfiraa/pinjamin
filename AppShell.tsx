import React, { useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Plus,
  Settings2,
  Sun,
  Users,
} from 'lucide-react';
import type { AppRoute, UserProfile } from '../types';
import { useTheme } from '../contexts/ThemeContext';

interface NavItem {
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Beranda', shortLabel: 'Beranda', icon: LayoutDashboard },
  { id: 'katalog', label: 'Katalog Aset', shortLabel: 'Katalog', icon: Package },
  { id: 'riwayat', label: 'Riwayat Saya', shortLabel: 'Riwayat', icon: ClipboardList },
  { id: 'kalender', label: 'Kalender Jadwal', shortLabel: 'Kalender', icon: CalendarDays },
  { id: 'admin-persetujuan', label: 'Persetujuan', shortLabel: 'Setujui', icon: CheckSquare, adminOnly: true },
  { id: 'admin-aset', label: 'Kelola Aset', shortLabel: 'Aset', icon: Settings2, adminOnly: true },
  { id: 'admin-pengguna', label: 'Data Pengguna', shortLabel: 'Pengguna', icon: Users, adminOnly: true },
];

interface AppShellProps {
  userProfile: UserProfile;
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenQuickBook: () => void;
  onSignOut: () => void;
  pendingApprovalCount: number;
  children: React.ReactNode;
}

export function AppShell({
  userProfile,
  activeRoute,
  onNavigate,
  onOpenQuickBook,
  onSignOut,
  pendingApprovalCount,
  children,
}: AppShellProps) {
  const { theme, toggleTheme } = useTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || userProfile.peran === 'admin');
  const mobileNav = visibleNav.slice(0, 5);
  const activeItem = visibleNav.find((i) => i.id === activeRoute) || visibleNav[0];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <CalendarCheck2 className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Pinjamin
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {!sidebarCollapsed && (
            <p className="px-3 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
              Menu Utama
            </p>
          )}
          {visibleNav
            .filter((item) => !item.adminOnly)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

          {userProfile.peran === 'admin' && (
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 space-y-1">
              {!sidebarCollapsed && (
                <p className="px-3 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Panel Admin
                </p>
              )}
              {visibleNav
                .filter((item) => item.adminOnly)
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      } ${sidebarCollapsed ? 'justify-center' : ''}`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && item.id === 'admin-persetujuan' && pendingApprovalCount > 0 && (
                        <span className="tabular-nums rounded-md bg-orange-100 dark:bg-orange-950/70 px-1.5 py-0.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
                          {pendingApprovalCount}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div
            className={`flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            {userProfile.photoURL ? (
              <img
                src={userProfile.photoURL}
                alt={userProfile.nama}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                {userProfile.nama.charAt(0).toUpperCase()}
              </div>
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {userProfile.nama}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {userProfile.peran === 'admin' ? 'Admin / Laboran' : 'Peminjam'}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onSignOut}
            title="Keluar"
            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors cursor-pointer ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Keluar Akun</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <CalendarCheck2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenQuickBook}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Ajukan Pinjam</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Keluar Akun"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile Admin Quick Switcher (when admin on mobile so all admin pages are reachable) */}
        {userProfile.peran === 'admin' && (
          <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
            {visibleNav
              .filter((i) => i.adminOnly)
              .map((item) => {
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                    {item.id === 'admin-persetujuan' && pendingApprovalCount > 0 ? ` (${pendingApprovalCount})` : ''}
                  </button>
                );
              })}
          </div>
        )}

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-2 flex items-center justify-around">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] py-1 rounded-xl text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-teal-600 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

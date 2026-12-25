import React, { useState } from 'react';
import {
  Home,
  MessageSquare,
  AudioLines,
  BrainCircuit,
  CheckSquare,
  Calendar,
  Wrench,
  Image,
  Code2,
  FileText,
  History,
  Settings,
  Menu,
  X,
  Bell,
  WifiOff,
} from 'lucide-react';
import { useApp } from './context/AppContext';
import type { AppView } from './types';
import { BRAND_ASSETS } from './lib/defaults';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { FloatingAssistant } from './components/FloatingAssistant';

import { HomeView } from './views/HomeView';
import { ChatView } from './views/ChatView';
import { LiveAIView } from './views/LiveAIView';
import { MemoryView } from './views/MemoryView';
import { TasksView } from './views/TasksView';
import { CalendarView } from './views/CalendarView';
import { ToolsView } from './views/ToolsView';
import { ImageCreatorView } from './views/ImageCreatorView';
import { CodingView } from './views/CodingView';
import { FilesView } from './views/FilesView';
import { ActivityView } from './views/ActivityView';
import { SettingsView } from './views/SettingsView';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'live', label: 'Live AI', icon: AudioLines },
  { id: 'memory', label: 'Memory', icon: BrainCircuit },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'tools', label: 'AI Tools', icon: Wrench },
  { id: 'images', label: 'Image Creator', icon: Image },
  { id: 'coding', label: 'Coding', icon: Code2 },
  { id: 'files', label: 'Files', icon: FileText },
  { id: 'activity', label: 'AI Activity', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  const {
    view,
    setView,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    toasts,
    user,
  } = useApp();

  const isOnline = useOnlineStatus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
  };

  const renderView = () => {
    switch (view) {
      case 'home': return <HomeView />;
      case 'chat': return <ChatView />;
      case 'live': return <LiveAIView />;
      case 'memory': return <MemoryView />;
      case 'tasks': return <TasksView />;
      case 'calendar': return <CalendarView />;
      case 'tools': return <ToolsView />;
      case 'images': return <ImageCreatorView />;
      case 'coding': return <CodingView />;
      case 'files': return <FilesView />;
      case 'activity': return <ActivityView />;
      case 'settings': return <SettingsView />;
      default: return <HomeView />;
    }
  };

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-dvh">
        <div className="h-16 px-4 flex items-center gap-3 border-b border-[var(--border-subtle)]">
          <img
            src={BRAND_ASSETS.orbAvatar}
            alt="IMRAN TASK AI"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
          />
          <span className="font-display font-semibold text-sm tracking-tight whitespace-nowrap truncate">
            IMRAN TASK AI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'accent-gradient text-white'
                    : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
          <button
            onClick={() => navigate('settings')}
            className="w-full text-left truncate hover:text-[var(--text-primary)] cursor-pointer"
          >
            {user ? user.email : 'Mod Tempatan · Log Masuk'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--text-secondary)] cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-semibold text-sm truncate whitespace-nowrap">
              {NAV_ITEMS.find((n) => n.id === view)?.label || 'IMRAN TASK AI'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  markAllNotificationsRead();
                }}
                className="relative p-2 rounded-xl surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Notifikasi"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] surface-panel rounded-2xl shadow-2xl p-3 space-y-2 z-50">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-sm font-semibold">Notifikasi</span>
                    <button onClick={clearNotifications} className="text-[11px] text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer">
                      Kosongkan
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[var(--text-secondary)]">Tiada notifikasi baharu.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="py-2.5 px-1 space-y-0.5">
                          <p className="text-xs font-medium">{n.title}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 px-4 lg:px-6 pt-4 pb-20 lg:pb-6 max-w-7xl w-full mx-auto">
          {renderView()}
        </main>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
              <span className="font-display font-semibold text-sm">IMRAN TASK AI</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-lg cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                      active ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Thumb Bar (4 primary tabs) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] grid grid-cols-5 items-center">
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'chat', label: 'Chat', icon: MessageSquare },
            { id: 'live', label: 'Live AI', icon: AudioLines },
            { id: 'tasks', label: 'Tasks', icon: CheckSquare },
            { id: 'settings', label: 'Tetapan', icon: Settings },
          ] as Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }>
        ).map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'accent-text' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-16 lg:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          Mod Luar Talian — Data tempatan digunakan
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed top-16 right-4 z-70 space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl pointer-events-auto border ${
              t.tone === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                : t.tone === 'error'
                  ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                  : t.tone === 'warning'
                    ? 'bg-amber-950/95 border-amber-500/40 text-amber-200'
                    : 'surface-panel text-[var(--text-primary)]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Draggable Floating AI Orb Assistant */}
      <FloatingAssistant />
    </div>
  );
}

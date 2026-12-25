import React from 'react';
import {
  MessageSquare,
  AudioLines,
  BrainCircuit,
  CheckSquare,
  Calendar,
  Wrench,
  Image,
  Code2,
  FileText,
  ArrowUpRight,
  ExternalLink,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_ASSETS } from '../lib/defaults';
import { PWAInstallButton } from '../components/PWAInstallButton';

export const HomeView: React.FC = () => {
  const { setView, tasks, events, memories, files, threads, setFloatingOpen } = useApp();
  const pendingTasks = tasks.filter((t) => !t.completed);
  const today = new Date().toISOString().slice(0, 10);
  const todayEvents = events.filter((e) => e.date === today);

  const quickModules = [
    { id: 'chat', label: 'AI Chat', desc: 'Perbualan pintar, UI interaktif & permainan', icon: MessageSquare },
    { id: 'live', label: 'Live AI & Kamera', desc: 'Suara dua hala, kamera & kongsi skrin', icon: AudioLines },
    { id: 'memory', label: 'Memori', desc: `${memories.length} rekod jangka panjang`, icon: BrainCircuit },
    { id: 'tasks', label: 'Tugasan', desc: `${pendingTasks.length} belum selesai`, icon: CheckSquare },
    { id: 'calendar', label: 'Kalendar', desc: `${todayEvents.length} acara hari ini`, icon: Calendar },
    { id: 'tools', label: 'Alatan AI', desc: 'Terjemah, OCR, kalkulator & carian web', icon: Wrench },
    { id: 'images', label: 'Pencipta Gambar', desc: 'Enjin visual dalaman & suntingan', icon: Image },
    { id: 'coding', label: 'Enjin Kod', desc: 'Editor, sandbox & eksport ZIP', icon: Code2 },
    { id: 'files', label: 'Fail', desc: `${files.length} fail dalam pustaka`, icon: FileText },
  ] as const;

  const androidLaunchers = [
    { label: 'YouTube', url: 'https://www.youtube.com' },
    { label: 'Google Maps', url: 'https://maps.google.com' },
    { label: 'Gmail', url: 'https://mail.google.com' },
    { label: 'Google Calendar', url: 'https://calendar.google.com' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden surface-panel min-h-[260px] flex items-end">
        <img
          src={BRAND_ASSETS.heroBanner}
          alt="IMRAN TASK AI Studio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/25" />
        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_ASSETS.orbAvatar}
              alt="Ikon IMRAN TASK AI"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-white/20"
            />
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
                IMRAN TASK AI
              </h1>
              <p className="text-xs sm:text-sm text-slate-300">
                Pembantu digital peribadi · produktiviti · suara · automasi
              </p>
            </div>
          </div>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
            Berbual secara interaktif, simpan memori jangka panjang, urus tugasan dan kalendar,
            analisis kamera atau skrin, bina kod dalam sandbox serta jana fail sebenar dari satu ruang kerja.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setView('chat')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl accent-gradient text-white text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              Mula Berbual
            </button>
            <button
              onClick={() => setFloatingOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4" />
              Buka Pembantu Terapung
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      </section>

      {/* Clean Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Perbualan', value: threads.length, target: 'chat' as const },
          { label: 'Memori Disimpan', value: memories.length, target: 'memory' as const },
          { label: 'Tugasan Aktif', value: pendingTasks.length, target: 'tasks' as const },
          { label: 'Fail Pustaka', value: files.length, target: 'files' as const },
        ].map((m) => (
          <button
            key={m.label}
            onClick={() => setView(m.target)}
            className="text-left surface-panel rounded-2xl p-4 hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[var(--text-secondary)]">{m.label}</p>
            <p className="font-display text-2xl font-semibold mt-1 tabular-nums">{m.value}</p>
          </button>
        ))}
      </section>

      {/* Ecosystem Modules */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Modul Ekosistem</h2>
          <button
            onClick={() => setView('activity')}
            className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Lihat Aktiviti AI
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => setView(mod.id)}
                className="group text-left surface-panel rounded-2xl p-4 flex items-start gap-3.5 hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                <div className="p-2.5 rounded-xl accent-soft-bg accent-text shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm truncate">{mod.label}</p>
                    <ArrowUpRight className="w-4 h-4 text-[var(--text-secondary)] opacity-60 group-hover:opacity-100 shrink-0" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">{mod.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Today Snapshot + Quick Android Links */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 surface-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Ringkasan Tugasan Terkini</h2>
            <button onClick={() => setView('tasks')} className="text-xs accent-text hover:underline cursor-pointer">
              Urus semua
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[var(--text-secondary)]">Belum ada tugasan aktif buat masa ini.</p>
              <button
                onClick={() => setView('tasks')}
                className="px-4 py-2 rounded-xl surface-elevated text-xs font-medium cursor-pointer"
              >
                Tambah Tugasan Pertama
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {pendingTasks.slice(0, 5).map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                      {t.category} · {t.dueDate || 'Tiada tarikh akhir'} · Keutamaan {t.priority}
                    </p>
                  </div>
                  <button
                    onClick={() => setView('tasks')}
                    className="text-xs surface-elevated px-3 py-1.5 rounded-lg cursor-pointer shrink-0"
                  >
                    Buka
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="surface-panel rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">Pintasan Aplikasi & Android</h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Pautan pantas melalui pelayar & Android Intent. Integrasi penuh Default Digital Assistant disediakan dalam panduan APK.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {androidLaunchers.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl surface-elevated text-xs font-medium hover:border-[var(--accent-primary)] transition-colors"
              >
                <span className="truncate">{item.label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
              </a>
            ))}
          </div>
          <button
            onClick={() => setView('settings')}
            className="w-full py-2.5 rounded-xl surface-elevated text-xs font-medium hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            Lihat Status Pembantu Android & APK
          </button>
        </div>
      </section>
    </div>
  );
};

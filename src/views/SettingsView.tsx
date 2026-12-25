import React, { useState } from 'react';
import JSZip from 'jszip';
import {
  LogIn,
  LogOut,
  Download,
  Trash2,
  Bell,
  ShieldCheck,
  Smartphone,
  Plug,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { VOICE_OPTIONS } from '../lib/defaults';
import type {
  AIPersonality,
  ColorMode,
  EdgeEffect,
  LanguageCode,
  ReasoningMode,
  ThemePreset,
} from '../types';
import { PWAInstallButton } from '../components/PWAInstallButton';

const CONNECTOR_LABELS: Record<string, { label: string; color: string }> = {
  connected: { label: 'Connected', color: 'text-emerald-400' },
  disconnected: { label: 'Disconnected', color: 'text-slate-400' },
  permission_required: { label: 'Permission Required', color: 'text-amber-400' },
  error: { label: 'Error', color: 'text-rose-400' },
};

export const SettingsView: React.FC = () => {
  const {
    user,
    loginWithGoogle,
    logout,
    settings,
    updateSettings,
    connectors,
    updateConnectorStatus,
    exportAllData,
    clearAllLocalData,
    showToast,
  } = useApp();

  const [confirmReset, setConfirmReset] = useState(false);

  const requestNotifPermission = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Pelayar ini tidak menyokong Notification API.', 'warning');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateConnectorStatus('notifications', 'connected');
      updateSettings({ notificationsEnabled: true });
      showToast('Notifikasi diaktifkan.', 'success');
    } else {
      updateConnectorStatus('notifications', 'permission_required');
      showToast('Kebenaran notifikasi tidak diberikan.', 'warning');
    }
  };

  const handleExportBackup = () => {
    const data = exportAllData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imran-task-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Fail sandaran penuh dimuat turun.', 'success');
  };

  const downloadAndroidBlueprint = async () => {
    const zip = new JSZip();
    zip.file(
      'README.md',
      `# IMRAN TASK AI v1.0.0 — Pelan Projek Android Native & GitHub APK ZIP\n\n` +
        `Sasaran: Android 9–15 (minSdkVersion 28, targetSdkVersion 35)\n` +
        `Peranti: Telefon, Tablet, Foldable, Android TV Box, Android TV & TX6 Android 9\n\n` +
        `## Cara Dapatkan APK & ZIP Melalui GitHub\n` +
        `1. Tekan butang GitHub dalam AI Studio untuk push projek ini ke repositori GitHub anda.\n` +
        `2. Buka repositori di GitHub dan masuk ke tab **Actions**.\n` +
        `3. Pilih workflow **Build IMRAN TASK AI Android APK ZIP** (tekan **Run workflow** jika perlu).\n` +
        `4. Setelah selesai (tanda hijau), muat turun **IMRAN-TASK-AI.apk** atau **IMRAN-TASK-AI-APK.zip** di bahagian **Artifacts** atau **Releases**.\n` +
        `5. Fail ZIP mengandungi: **IMRAN-TASK-AI.apk**, **CARA-PASANG.md**, dan **VERSION.txt**.\n`
    );
    zip.file(
      'VERSION.txt',
      `APP_NAME=IMRAN TASK AI\nVERSION=1.0.0\nMIN_SDK=28 (Android 9)\nTARGET_SDK=35 (Android 15)\nDEVICES=Smartphone, Tablet, Foldable, Android TV, Android TV Box, TX6 Android 9\n`
    );
    zip.file(
      'AndroidManifest-snippet.xml',
      `<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n` +
        `  <uses-permission android:name="android.permission.INTERNET" />\n` +
        `  <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n` +
        `  <uses-permission android:name="android.permission.RECORD_AUDIO" />\n` +
        `  <uses-permission android:name="android.permission.CAMERA" />\n` +
        `  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n` +
        `  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />\n` +
        `  <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n` +
        `  <uses-feature android:name="android.software.leanback" android:required="false" />\n` +
        `  <uses-feature android:name="android.hardware.camera" android:required="false" />\n` +
        `  <uses-feature android:name="android.hardware.microphone" android:required="false" />\n\n` +
        `  <application android:label="IMRAN TASK AI" android:hardwareAccelerated="true">\n` +
        `    <activity android:name=".MainActivity" android:exported="true" android:screenOrientation="unspecified" android:windowSoftInputMode="adjustResize">\n` +
        `      <intent-filter>\n` +
        `        <action android:name="android.intent.action.MAIN" />\n` +
        `        <category android:name="android.intent.category.LAUNCHER" />\n` +
        `        <category android:name="android.intent.category.LEANBACK_LAUNCHER" />\n` +
        `      </intent-filter>\n` +
        `      <intent-filter>\n` +
        `        <action android:name="android.intent.action.ASSIST" />\n` +
        `        <category android:name="android.intent.category.DEFAULT" />\n` +
        `      </intent-filter>\n` +
        `    </activity>\n` +
        `  </application>\n` +
        `</manifest>\n`
    );
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'imran-task-ai-android-blueprint.zip';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Rangka projek Android ZIP dimuat turun.', 'success');
  };

  return (
    <div className="space-y-5 pb-10 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Tetapan & Hab Sistem</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Urus akaun, tema, bahasa, personaliti AI, suara, memori, kebenaran connector dan integrasi Android.
        </p>
      </div>

      {/* Account & Cloud Sync */}
      <section className="surface-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold">Akaun & Segerak Awan (Firebase)</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {user
              ? `Log masuk sebagai ${user.displayName || user.email} · penyegerakan awan aktif`
              : 'Data disimpan secara tempatan. Log masuk Google untuk menyegerakkan memori, tugasan dan kalendar antara peranti.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          {user ? (
            <button onClick={logout} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl surface-elevated text-xs font-medium cursor-pointer">
              <LogOut className="w-3.5 h-3.5" /> Log Keluar
            </button>
          ) : (
            <button onClick={loginWithGoogle} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
              <LogIn className="w-3.5 h-3.5" /> Log Masuk Google
            </button>
          )}
        </div>
      </section>

      {/* Theme & Display */}
      <section className="surface-panel rounded-2xl p-5 space-y-4">
        <h2 className="font-display text-base font-semibold">Tema, Mod Paparan & Bahasa</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Nama Paparan</label>
            <input
              value={settings.displayName}
              onChange={(e) => updateSettings({ displayName: e.target.value })}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Bahasa Utama</label>
            <select
              value={settings.language}
              onChange={(e) => updateSettings({ language: e.target.value as LanguageCode })}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              <option value="ms">Bahasa Melayu</option>
              <option value="en">English</option>
              <option value="ar">العربية (Arab)</option>
              <option value="ja">日本語 (Jepun)</option>
              <option value="zh">简体中文 (Cina)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Mod Warna</label>
            <select
              value={settings.colorMode}
              onChange={(e) => updateSettings({ colorMode: e.target.value as ColorMode })}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
              <option value="system">System Default</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-[var(--text-secondary)]">Pilihan Tema</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'black-purple', label: 'Black + Purple' },
                { id: 'black-blue', label: 'Black + Blue' },
                { id: 'white-blue', label: 'White + Blue' },
                { id: 'custom', label: 'Custom Theme' },
              ] as Array<{ id: ThemePreset; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                onClick={() =>
                  updateSettings({
                    themePreset: t.id,
                    ...(t.id === 'white-blue' ? { colorMode: 'light' } : { colorMode: 'dark' }),
                  })
                }
                className={`py-2.5 px-3 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  settings.themePreset === t.id ? 'accent-gradient text-white' : 'surface-elevated'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {settings.themePreset === 'custom' && (
            <div className="flex items-center gap-3 pt-2">
              <label className="text-xs text-[var(--text-secondary)]">Warna aksen tersuai:</label>
              <input
                type="color"
                value={settings.customAccent}
                onChange={(e) => updateSettings({ customAccent: e.target.value })}
                className="w-10 h-8 rounded cursor-pointer bg-transparent"
              />
              <span className="font-mono text-xs">{settings.customAccent}</span>
            </div>
          )}
        </div>
      </section>

      {/* AI Personality, Reasoning, Voice */}
      <section className="surface-panel rounded-2xl p-5 space-y-4">
        <h2 className="font-display text-base font-semibold">Personaliti, Penaakulan & Suara AI</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Personaliti AI</label>
            <select
              value={settings.personality}
              onChange={(e) => updateSettings({ personality: e.target.value as AIPersonality })}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              <option value="adaptif">Adaptif (Mengikut keadaan)</option>
              <option value="mesra">Mesra & Bersahabat</option>
              <option value="bijak">Bijak & Teliti</option>
              <option value="serius">Serius & Profesional</option>
              <option value="teruja">Teruja & Menyokong</option>
              <option value="tegas">Tegas (Amaran)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Mod Kecerdasan Lalai</label>
            <select
              value={settings.reasoningMode}
              onChange={(e) => updateSettings({ reasoningMode: e.target.value as ReasoningMode })}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              <option value="pantas">Pantas</option>
              <option value="biasa">Biasa</option>
              <option value="mendalam">Mendalam</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[var(--text-secondary)]">Suara AI</label>
            <select
              value={settings.voiceName}
              onChange={(e) => {
                const v = VOICE_OPTIONS.find((x) => x.id === e.target.value);
                updateSettings({ voiceName: e.target.value, voiceGender: v?.gender || 'lelaki' });
              }}
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Floating Assistant & Notifications */}
      <section className="surface-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 accent-text" />
          <h2 className="font-display text-base font-semibold">Pembantu Terapung, Memori & Notifikasi</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl surface-elevated cursor-pointer">
            <div>
              <p className="text-sm font-medium">Pembantu AI Terapung (Orb)</p>
              <p className="text-xs text-[var(--text-secondary)]">Papar butang orb terapung boleh dialih</p>
            </div>
            <input
              type="checkbox"
              checked={settings.floatingEnabled}
              onChange={(e) => updateSettings({ floatingEnabled: e.target.checked })}
              className="w-4 h-4 accent-violet-500"
            />
          </label>
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl surface-elevated cursor-pointer">
            <div>
              <p className="text-sm font-medium">Simpan Memori Automatik</p>
              <p className="text-xs text-[var(--text-secondary)]">Mati secara lalai demi privasi anda</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoMemory}
              onChange={(e) => updateSettings({ autoMemory: e.target.checked })}
              className="w-4 h-4 accent-violet-500"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs text-[var(--text-secondary)]">Kesan Cahaya Tepi Skrin</p>
            <div className="flex flex-wrap gap-1.5">
              {(['purple', 'blue', 'cyan', 'pink', 'rainbow'] as EdgeEffect[]).map((eff) => (
                <button
                  key={eff}
                  onClick={() => updateSettings({ floatingEdgeEffect: eff })}
                  className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer ${
                    settings.floatingEdgeEffect === eff ? 'accent-gradient text-white' : 'surface-elevated'
                  }`}
                >
                  {eff}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={requestNotifPermission}
            className="px-4 py-2 rounded-xl surface-elevated text-xs font-medium cursor-pointer"
          >
            Aktifkan Notifikasi Peranti
          </button>
        </div>
      </section>

      {/* Connector Hub */}
      <section className="surface-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Plug className="w-4 h-4 accent-text" />
            <h2 className="font-display text-base font-semibold">AI Connector Hub</h2>
          </div>
          <button
            onClick={() => {
              connectors.forEach((c) => updateConnectorStatus(c.id, 'connected'));
              showToast('Semua connector telah disambungkan.', 'success');
            }}
            className="text-xs px-3 py-1.5 rounded-lg surface-elevated hover:border-[var(--accent-primary)] font-medium cursor-pointer"
          >
            Sambung Semua
          </button>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {connectors.map((c) => {
            const st = CONNECTOR_LABELS[c.status] || CONNECTOR_LABELS.connected;
            return (
              <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{c.description}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] opacity-80 mt-0.5">{c.permissionNote}</p>
                </div>
                <button
                  onClick={() => {
                    updateConnectorStatus(c.id, c.status === 'connected' ? 'disconnected' : 'connected');
                    showToast(
                      `${c.name}: ${c.status === 'connected' ? 'Diputuskan' : 'Disambungkan'}`,
                      'info'
                    );
                  }}
                  className={`text-xs font-medium shrink-0 px-2.5 py-1 rounded-lg surface-elevated cursor-pointer ${st.color}`}
                >
                  {st.label}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Android Digital Assistant & APK Architecture */}
      <section className="surface-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 accent-text" />
          <h2 className="font-display text-base font-semibold">Pembantu Digital Android & Status APK</h2>
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Dalam pelayar web/PWA, IMRAN TASK AI menyokong pemasangan ke skrin utama, storan luar talian, suara, kamera, perkongsian skrin dan pintasan pautan Android. Ciri <strong>Default Digital Assistant</strong> peringkat sistem serta overlay di atas aplikasi lain memerlukan bungkusan <strong>APK Native Android 9+</strong> (tanpa root).
        </p>
        <button
          onClick={downloadAndroidBlueprint}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl surface-elevated text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
        >
          <Package className="w-4 h-4" /> Muat Turun Rangka Android ZIP (Manifest & Panduan)
        </button>
      </section>

      {/* Backup, Privacy & Reset */}
      <section className="surface-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 accent-text" />
          <h2 className="font-display text-base font-semibold">Privasi, Sandaran & Eksport Data</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" /> Eksport Semua Data (JSON)
          </button>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl surface-elevated text-xs font-medium hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Tetapkan Semula Data Tempatan
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 surface-elevated px-3 py-2 rounded-xl text-xs">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Pasti padam semua data tempatan?</span>
              <button
                onClick={() => {
                  clearAllLocalData();
                  setConfirmReset(false);
                }}
                className="text-rose-400 font-semibold cursor-pointer"
              >
                Ya, Padam
              </button>
              <button onClick={() => setConfirmReset(false)} className="text-[var(--text-secondary)] cursor-pointer">
                Batal
              </button>
            </div>
          )}
        </div>
        <p className="text-[11px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
          IMRAN TASK AI · Direka secara modular untuk produktiviti, memori, suara, automasi dan kawalan privasi pengguna.
        </p>
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`inline-flex items-center gap-2 rounded-xl accent-gradient text-white font-medium transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Pasang PWA
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl surface-elevated px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Pasang iOS
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="surface-panel rounded-2xl p-6 max-w-sm w-full space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold">Pasang pada iPhone / iPad</h3>
                <button onClick={() => setShowIOSGuide(false)} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[var(--text-secondary)] space-y-2 list-decimal pl-5">
                <li>Tekan butang <strong>Kongsi (Share)</strong> pada Safari.</li>
                <li>Pilih <strong>Tambah ke Skrin Utama (Add to Home Screen)</strong>.</li>
                <li>Tekan <strong>Tambah</strong> untuk membuka IMRAN TASK AI seperti aplikasi natif.</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl accent-gradient text-white text-sm font-medium cursor-pointer"
              >
                Faham
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

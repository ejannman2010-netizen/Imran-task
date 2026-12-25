import React, { useMemo, useState } from 'react';
import { Search, Download, Trash2, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ActivityKind } from '../types';

const KINDS: Array<{ id: 'all' | ActivityKind; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'chat', label: 'Chat' },
  { id: 'voice', label: 'Suara' },
  { id: 'image', label: 'Gambar' },
  { id: 'file', label: 'Fail' },
  { id: 'coding', label: 'Kod' },
  { id: 'task', label: 'Tugasan' },
  { id: 'connector', label: 'Connector' },
  { id: 'search', label: 'Carian' },
  { id: 'camera', label: 'Kamera' },
  { id: 'memory', label: 'Memori' },
];

export const ActivityView: React.FC = () => {
  const { activities, clearActivities, updateActivityStatus } = useApp();
  const [kind, setKind] = useState<'all' | ActivityKind>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activities.filter((a) => {
      if (kind !== 'all' && a.kind !== kind) return false;
      if (!q) return true;
      return a.title.toLowerCase().includes(q) || a.detail.toLowerCase().includes(q);
    });
  }, [activities, kind, query]);

  const exportLog = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imran-activity-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Aktiviti & Sejarah AI</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Rekod audit berasingan bagi chat, suara, gambar, fail, pengekodan, carian web dan tindakan connector.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportLog} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-panel text-xs font-medium cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Eksport
          </button>
          <button onClick={() => clearActivities(kind === 'all' ? undefined : kind)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-panel text-xs font-medium hover:text-rose-400 cursor-pointer">
            <Trash2 className="w-3.5 h-3.5" /> Padam
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari sejarah aktiviti..." className="w-full h-10 rounded-xl surface-panel pl-9 pr-3 text-sm outline-none" />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {KINDS.map((k) => (
          <button
            key={k.id}
            onClick={() => setKind(k.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              kind === k.id ? 'accent-gradient text-white' : 'surface-panel text-[var(--text-secondary)]'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="surface-panel rounded-2xl divide-y divide-[var(--border-subtle)]">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--text-secondary)]">Tiada log aktiviti buat masa ini.</p>
        ) : (
          filtered.map((a) => (
            <div key={a.id} className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium">{a.title}</p>
                {a.detail && <p className="text-xs text-[var(--text-secondary)] truncate">{a.detail}</p>}
                <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {new Date(a.createdAt).toLocaleString('ms-MY')} · {a.kind} ·{' '}
                  <span className={a.status === 'berjaya' ? 'text-emerald-400' : a.status === 'ralat' ? 'text-rose-400' : 'text-amber-400'}>
                    {a.status}
                  </span>
                </p>
              </div>
              {a.status === 'menunggu' && (
                <button
                  onClick={() => updateActivityStatus(a.id, 'dibatalkan')}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 cursor-pointer shrink-0"
                >
                  <XCircle className="w-3.5 h-3.5" /> Batal
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

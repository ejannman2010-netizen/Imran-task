import React, { useState } from 'react';
import { Check, CheckSquare, Square, ExternalLink, CalendarPlus, ListPlus, BookmarkPlus, Mail } from 'lucide-react';
import type { ImranUISpec } from '../types';
import { useApp } from '../context/AppContext';

interface Props {
  spec: ImranUISpec;
  onSendReply: (text: string) => void;
}

export const InteractiveUIBlock: React.FC<Props> = ({ spec, onSendReply }) => {
  const { addTask, addEvent, addMemory, setView, showToast, logActivity } = useApp();

  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [formValues, setFormValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of spec.fields || []) init[f.id] = f.value || '';
    return init;
  });
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirmAction = () => {
    if (!spec.action || confirmed) return;
    const { kind, payload } = spec.action;
    if (kind === 'create_task') {
      addTask({
        title: payload.title || 'Tugasan dari Chat',
        notes: payload.notes || '',
        dueDate: payload.dueDate || '',
        dueTime: payload.dueTime || '',
        priority: (payload.priority as 'rendah' | 'sederhana' | 'tinggi' | 'kritikal') || 'sederhana',
        category: payload.category || 'Umum',
        recurrence: 'sekali',
        followUp: true,
        completed: false,
      });
    } else if (kind === 'create_event') {
      addEvent({
        title: payload.title || 'Acara dari Chat',
        description: payload.description || '',
        date: payload.date || new Date().toISOString().slice(0, 10),
        startTime: payload.startTime || '09:00',
        endTime: payload.endTime || '10:00',
        location: payload.location || '',
        reminderMinutes: 15,
      });
    } else if (kind === 'save_memory') {
      addMemory({
        category: (payload.category as 'personal' | 'idea' | 'project') || 'idea',
        factType: 'fakta',
        title: payload.title || 'Memori Chat',
        content: payload.content || '',
        source: 'Perbualan IMRAN TASK AI',
        keywords: payload.keywords || '',
      });
    } else if (kind === 'open_app') {
      const url = payload.url || `https://www.google.com/search?q=${encodeURIComponent(payload.app || '')}`;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.click();
      logActivity('connector', `Buka pautan aplikasi: ${payload.app || url}`, url, 'berjaya');
    } else if (kind === 'send_email') {
      const mailto = `mailto:${encodeURIComponent(payload.to || '')}?subject=${encodeURIComponent(payload.subject || '')}&body=${encodeURIComponent(payload.body || '')}`;
      const a = document.createElement('a');
      a.href = mailto;
      a.click();
      logActivity('connector', `Draf e-mel dibuka: ${payload.to || ''}`, payload.subject || '', 'berjaya');
    } else if (kind === 'navigate' && payload.view) {
      setView(payload.view as 'tasks' | 'calendar' | 'memory' | 'files' | 'tools');
    }
    setConfirmed(true);
    showToast('Tindakan disahkan dan dilaksanakan.', 'success');
  };

  if (spec.type === 'quiz' || spec.type === 'true_false') {
    const isCorrect = selectedOpt && spec.correctOptionId && selectedOpt === spec.correctOptionId;
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-3">
        <div>
          <p className="font-display font-semibold text-sm">{spec.title}</p>
          {spec.question && <p className="text-sm text-[var(--text-primary)] mt-1">{spec.question}</p>}
        </div>
        <div className={`grid gap-2 ${spec.type === 'true_false' ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
          {(spec.options || []).map((opt) => {
            const picked = selectedOpt === opt.id;
            const hasKey = Boolean(spec.correctOptionId);
            const correct = hasKey && spec.correctOptionId === opt.id;
            let stateStyle = 'surface-panel hover:border-[var(--accent-primary)]';
            if (selectedOpt) {
              if (hasKey) {
                if (correct) stateStyle = 'bg-emerald-500/15 border border-emerald-500/60 text-emerald-300';
                else if (picked) stateStyle = 'bg-rose-500/15 border border-rose-500/60 text-rose-300';
              } else if (picked) {
                stateStyle = 'accent-soft-bg border border-[var(--accent-primary)] text-[var(--text-primary)]';
              }
            }
            return (
              <button
                key={opt.id}
                onClick={() => setSelectedOpt(opt.id)}
                className={`text-left px-3.5 py-2.5 rounded-lg text-sm transition-colors flex items-center gap-2.5 cursor-pointer ${stateStyle}`}
              >
                <span className="font-mono text-xs font-semibold opacity-75 shrink-0">{opt.id}.</span>
                <span className="leading-snug">{opt.label}</span>
              </button>
            );
          })}
        </div>
        {selectedOpt && (
          <div className="text-xs rounded-lg p-3 bg-black/20 space-y-2">
            <p
              className={
                spec.correctOptionId
                  ? isCorrect
                    ? 'text-emerald-400 font-semibold'
                    : 'text-amber-300 font-semibold'
                  : 'accent-text font-semibold'
              }
            >
              {spec.correctOptionId
                ? isCorrect
                  ? 'Jawapan tepat! Syabas.'
                  : `Jawapan kurang tepat. Pilihan betul ialah ${spec.correctOptionId}.`
                : `Pilihan anda direkod: ${(spec.options || []).find((o) => o.id === selectedOpt)?.label || selectedOpt} (tiada jawapan betul/salah)`}
            </p>
            {spec.explanation && <p className="text-[var(--text-secondary)]">{spec.explanation}</p>}
            {!spec.correctOptionId && (
              <button
                type="button"
                onClick={() => {
                  const label = (spec.options || []).find((o) => o.id === selectedOpt)?.label || selectedOpt;
                  onSendReply(`Pilihan saya untuk "${spec.title}": ${label}`);
                }}
                className="px-3 py-1.5 rounded-lg accent-gradient text-white text-[11px] font-medium cursor-pointer"
              >
                Hantar Jawapan
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (spec.type === 'checklist') {
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-2.5">
        <p className="font-display font-semibold text-sm">{spec.title}</p>
        {(spec.options || []).map((opt) => {
          const checked = Boolean(checkedIds[opt.id]);
          return (
            <button
              key={opt.id}
              onClick={() => setCheckedIds((prev) => ({ ...prev, [opt.id]: !prev[opt.id] }))}
              className="w-full flex items-center gap-3 text-left py-1.5 text-sm hover:opacity-90 cursor-pointer"
            >
              {checked ? (
                <CheckSquare className="w-4 h-4 accent-text shrink-0" />
              ) : (
                <Square className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              )}
              <span className={checked ? 'line-through text-[var(--text-secondary)]' : ''}>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (spec.type === 'form') {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const summary = (spec.fields || [])
            .map((f) => `${f.label}: ${formValues[f.id] || '-'}`)
            .join(', ');
          onSendReply(`Jawapan borang "${spec.title}" — ${summary}`);
        }}
        className="surface-elevated rounded-xl p-4 my-3 space-y-3"
      >
        <div>
          <p className="font-display font-semibold text-sm">{spec.title}</p>
          {spec.description && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{spec.description}</p>}
        </div>
        <div className="space-y-2.5">
          {(spec.fields || []).map((f) => (
            <div key={f.id} className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)] flex justify-between">
                <span>{f.label}</span>
                {f.type === 'slider' && <span className="font-mono tabular-nums">{formValues[f.id] || f.min || 0}</span>}
              </label>
              {f.type === 'select' ? (
                <select
                  value={formValues[f.id] || ''}
                  onChange={(e) => setFormValues((p) => ({ ...p, [f.id]: e.target.value }))}
                  className="w-full h-10 rounded-lg surface-panel px-3 text-sm outline-none"
                >
                  <option value="">Pilih...</option>
                  {(f.options || []).map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              ) : f.type === 'radio' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(f.options || []).map((o) => {
                    const active = formValues[f.id] === o;
                    return (
                      <label
                        key={o}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                          active ? 'accent-soft-bg border border-[var(--accent-primary)]' : 'surface-panel'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`radio-${spec.title}-${f.id}`}
                          value={o}
                          checked={active}
                          onChange={() => setFormValues((p) => ({ ...p, [f.id]: o }))}
                          className="accent-violet-500"
                        />
                        <span>{o}</span>
                      </label>
                    );
                  })}
                </div>
              ) : f.type === 'slider' ? (
                <input
                  type="range"
                  min={f.min ?? 0}
                  max={f.max ?? 10}
                  value={formValues[f.id] || String(f.min ?? 5)}
                  onChange={(e) => setFormValues((p) => ({ ...p, [f.id]: e.target.value }))}
                  className="w-full accent-violet-500"
                />
              ) : (
                <input
                  type={f.type}
                  value={formValues[f.id] || ''}
                  onChange={(e) => setFormValues((p) => ({ ...p, [f.id]: e.target.value }))}
                  className="w-full h-10 rounded-lg surface-panel px-3 text-sm outline-none"
                />
              )}
            </div>
          ))}
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg accent-gradient text-white text-xs font-medium cursor-pointer"
        >
          Hantar
        </button>
      </form>
    );
  }

  if (spec.type === 'chart') {
    const data = spec.chartData || [];
    const maxVal = Math.max(1, ...data.map((d) => Number(d.value) || 0));
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-3">
        <p className="font-display font-semibold text-sm">{spec.title}</p>
        <div className="space-y-2.5">
          {data.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-primary)]">{item.label}</span>
                <span className="font-mono tabular-nums text-[var(--text-secondary)]">{item.value}</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full accent-gradient transition-all duration-300"
                  style={{ width: `${Math.min(100, (Number(item.value) / maxVal) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (spec.type === 'confirm' && spec.action) {
    const icon =
      spec.action.kind === 'create_task' ? (
        <ListPlus className="w-4 h-4" />
      ) : spec.action.kind === 'create_event' ? (
        <CalendarPlus className="w-4 h-4" />
      ) : spec.action.kind === 'save_memory' ? (
        <BookmarkPlus className="w-4 h-4" />
      ) : spec.action.kind === 'send_email' ? (
        <Mail className="w-4 h-4" />
      ) : (
        <ExternalLink className="w-4 h-4" />
      );

    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg accent-soft-bg accent-text shrink-0">{icon}</div>
          <div className="min-w-0">
            <p className="font-display font-semibold text-sm">{spec.title}</p>
            {spec.description && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{spec.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleConfirmAction}
            disabled={confirmed}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg accent-gradient text-white text-xs font-medium disabled:opacity-60 cursor-pointer"
          >
            {confirmed && <Check className="w-3.5 h-3.5" />}
            {confirmed ? 'Dilaksanakan' : 'Sahkan Tindakan'}
          </button>
          {!confirmed && (
            <button
              onClick={() => onSendReply('Batal tindakan ini.')}
              className="px-3.5 py-2 rounded-lg surface-panel text-xs font-medium cursor-pointer"
            >
              Batal
            </button>
          )}
        </div>
      </div>
    );
  }

  if (spec.type === 'buttons') {
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-2.5">
        <p className="font-display font-semibold text-sm">{spec.title}</p>
        {spec.description && <p className="text-xs text-[var(--text-secondary)]">{spec.description}</p>}
        <div className="flex flex-wrap gap-2">
          {(spec.options || []).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSendReply(opt.value || opt.label)}
              className="px-3.5 py-2 rounded-lg surface-panel hover:border-[var(--accent-primary)] text-xs font-medium cursor-pointer transition-colors"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (spec.type === 'card') {
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-2 border border-[var(--border-subtle)]">
        <p className="font-display font-semibold text-sm">{spec.title}</p>
        {spec.description && <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{spec.description}</p>}
        {spec.question && <p className="text-sm text-[var(--text-primary)]">{spec.question}</p>}
        {spec.options && spec.options.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {spec.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSendReply(opt.value || opt.label)}
                className="px-3 py-1.5 rounded-lg accent-gradient text-white text-xs font-medium cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (spec.type === 'table' && spec.columns && spec.rows) {
    return (
      <div className="surface-elevated rounded-xl p-4 my-3 space-y-2 overflow-x-auto">
        <p className="font-display font-semibold text-sm">{spec.title}</p>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              {spec.columns.map((col, i) => (
                <th key={i} className="text-left p-2 border border-[var(--border-subtle)] bg-white/5 font-semibold">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} className="p-2 border border-[var(--border-subtle)]">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
};

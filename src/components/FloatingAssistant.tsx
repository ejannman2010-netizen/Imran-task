import React, { useRef, useState } from 'react';
import { Mic, MicOff, Send, X, ExternalLink, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import { BRAND_ASSETS } from '../lib/defaults';

interface FloatingResponse {
  reply: string;
  intent: string;
  target: string;
  actionUrl?: string;
}

const ANDROID_SHORTCUTS: Record<string, string> = {
  youtube: 'https://www.youtube.com',
  maps: 'https://maps.google.com',
  peta: 'https://maps.google.com',
  gmail: 'https://mail.google.com',
  kalendar: 'https://calendar.google.com',
  calendar: 'https://calendar.google.com',
  whatsapp: 'https://web.whatsapp.com',
};

export const FloatingAssistant: React.FC = () => {
  const {
    settings,
    floatingOpen,
    setFloatingOpen,
    addTask,
    addEvent,
    setView,
    logActivity,
    showToast,
  } = useApp();

  const [pos, setPos] = useState({ x: 20, y: 92 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<FloatingResponse | null>(null);

  if (!settings.floatingEnabled) return null;

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = dragRef.current.startX - e.clientX;
    const dy = dragRef.current.startY - e.clientY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
    const nextX = Math.max(12, Math.min(window.innerWidth - 76, dragRef.current.origX + dx));
    const nextY = Math.max(76, Math.min(window.innerHeight - 90, dragRef.current.origY + dy));
    setPos({ x: nextX, y: nextY });
  };

  const onPointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      setFloatingOpen(!floatingOpen);
    }
    dragRef.current = null;
  };

  const runCommand = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setBusy(true);
    setResult(null);
    try {
      const resp = await fetch(apiUrl('/api/ai/intent'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utterance: clean, language: settings.language }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Ralat arahan suara');

      let actionUrl: string | undefined;
      if (data.intent === 'open_app' && data.target) {
        const key = String(data.target).toLowerCase();
        actionUrl = Object.entries(ANDROID_SHORTCUTS).find(([k]) => key.includes(k))?.[1];
        logActivity('connector', `Arahan buka aplikasi: ${data.target}`, actionUrl ? 'Pautan tersedia' : 'Perlu aplikasi Android natif', 'berjaya');
      } else if (data.intent === 'create_task' && data.target) {
        addTask({
          title: String(data.target),
          notes: `Dicipta melalui Pembantu Terapung: "${clean}"`,
          dueDate: String(data.date || new Date().toISOString().slice(0, 10)),
          dueTime: String(data.time || ''),
          priority: 'sederhana',
          category: 'Suara',
          recurrence: 'sekali',
          followUp: true,
          completed: false,
        });
      } else if (data.intent === 'create_event' && data.target) {
        addEvent({
          title: String(data.target),
          description: `Dicipta melalui Pembantu Terapung`,
          date: String(data.date || new Date().toISOString().slice(0, 10)),
          startTime: String(data.time || '09:00'),
          endTime: '10:00',
          location: '',
          reminderMinutes: 15,
        });
      } else if (data.intent === 'create_file') {
        setView('files');
      } else if (data.intent === 'search_web') {
        setView('tools');
      }

      setResult({
        reply: data.reply || 'Arahan diterima.',
        intent: data.intent,
        target: data.target || '',
        actionUrl,
      });
      setInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses arahan';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Pelayar ini tidak menyokong pengecaman suara terus. Gunakan input teks.', 'warning');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    try {
      const rec = new (SpeechRec as new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      })();
      rec.lang = settings.language === 'ms' ? 'ms-MY' : settings.language === 'en' ? 'en-US' : settings.language;
      rec.interimResults = false;
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        setInput(transcript);
        runCommand(transcript);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const edgeClass = `edge-glow-overlay edge-glow-${settings.floatingEdgeEffect}`;

  return (
    <>
      {floatingOpen && <div className={edgeClass} aria-hidden="true" />}

      {floatingOpen && (
        <div
          className="fixed z-70 w-[min(92vw,360px)] surface-panel rounded-2xl shadow-2xl p-4 space-y-3"
          style={{ right: 16, bottom: Math.min(window.innerHeight - 360, pos.y + 68) }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={BRAND_ASSETS.orbAvatar}
                alt="IMRAN TASK AI Orb"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold truncate">Pembantu Terapung</p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  Arahan pantas · suara atau teks
                </p>
              </div>
            </div>
            <button
              onClick={() => setFloatingOpen(false)}
              className="p-2 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] cursor-pointer"
              aria-label="Tutup pembantu terapung"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['Buka YouTube', 'Ingatkan saya esok 8 pagi', 'Semak cuaca hari ini'].map((q) => (
              <button
                key={q}
                onClick={() => runCommand(q)}
                className="text-xs px-2.5 py-1.5 rounded-lg surface-elevated hover:border-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
              >
                {q}
              </button>
            ))}
          </div>

          {result && (
            <div className="surface-elevated rounded-xl p-3 space-y-2 text-xs">
              <p className="text-[var(--text-primary)] leading-relaxed">{result.reply}</p>
              {result.actionUrl && (
                <a
                  href={result.actionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 accent-text font-medium hover:underline"
                >
                  Buka {result.target}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(input);
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleVoice}
              className={`min-w-[40px] h-10 rounded-xl flex items-center justify-center cursor-pointer ${
                listening ? 'bg-rose-500 text-white' : 'surface-elevated text-[var(--text-secondary)]'
              }`}
              aria-label="Guna suara"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Taip arahan pantas..."
              className="flex-1 min-w-0 h-10 rounded-xl surface-elevated px-3 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="min-w-[40px] h-10 rounded-xl accent-gradient text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              aria-label="Hantar arahan"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-[11px] text-[var(--text-secondary)]">
            Tip: Overlay di atas aplikasi luar memerlukan APK Android natif dengan kebenaran Display Over Other Apps.
          </p>
        </div>
      )}

      {/* Draggable Floating Orb */}
      <button
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        style={{ right: pos.x, bottom: pos.y, touchAction: 'none' }}
        className="fixed z-70 w-14 h-14 rounded-full p-0.5 accent-gradient shadow-[0_8px_30px_rgba(139,92,246,0.45)] transition-transform active:scale-95 cursor-grab active:cursor-grabbing"
        aria-label="Buka Pembantu AI Terapung"
        title="IMRAN TASK AI — Heret untuk alih, klik untuk buka"
      >
        <img
          src={BRAND_ASSETS.orbAvatar}
          alt="IMRAN Orb"
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-full object-cover bg-[#07070d]"
        />
      </button>
    </>
  );
};

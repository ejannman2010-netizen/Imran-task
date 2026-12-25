import React, { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Languages,
  FileText,
  Lightbulb,
  PenLine,
  ListChecks,
  ScanText,
  Calculator,
  Globe,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import { evaluateScientific } from '../lib/calcEngine';
import type { SearchSource } from '../types';

type ToolTab = 'translate' | 'summarize' | 'ideas' | 'writing' | 'planner' | 'ocr' | 'calc' | 'search';

const CALC_BUTTONS = [
  'sin(', 'cos(', 'tan(', 'sqrt(', '(',
  'log(', 'ln(', '^', 'π', ')',
  '7', '8', '9', '÷', 'C',
  '4', '5', '6', '×', '⌫',
  '1', '2', '3', '-', '%',
  '0', '.', 'e', '+', '=',
];

export const ToolsView: React.FC = () => {
  const { settings, logActivity, showToast } = useApp();
  const [tab, setTab] = useState<ToolTab>('translate');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [sources, setSources] = useState<SearchSource[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Tool options
  const [fromLang, setFromLang] = useState('Pengesanan automatik');
  const [toLang, setToLang] = useState('English');
  const [summaryLen, setSummaryLen] = useState('sederhana');
  const [ideaCat, setIdeaCat] = useState('aplikasi');
  const [writeTone, setWriteTone] = useState('profesional');

  // OCR
  const [ocrPreview, setOcrPreview] = useState<string | null>(null);
  const [ocrMime, setOcrMime] = useState('image/jpeg');
  const ocrInputRef = useRef<HTMLInputElement>(null);

  // Scientific calculator state
  const [expr, setExpr] = useState('');
  const [calcResult, setCalcResult] = useState('');
  const [calcError, setCalcError] = useState('');
  const [useDeg, setUseDeg] = useState(true);
  const [calcHistory, setCalcHistory] = useState<Array<{ expr: string; result: string }>>([]);

  const runTool = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim()) return;
    setBusy(true);
    setOutput('');
    setSources([]);

    try {
      if (tab === 'search') {
        const resp = await fetch(apiUrl('/api/ai/search'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: input.trim(), language: settings.language }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Carian gagal');
        setOutput(data.text || '');
        setSources(Array.isArray(data.sources) ? data.sources : []);
        logActivity('search', 'Carian web masa nyata', input.trim().slice(0, 80), 'berjaya');
      } else {
        const resp = await fetch(apiUrl('/api/ai/tool'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tool: tab,
            input: input.trim(),
            language: settings.language,
            options: {
              from: fromLang,
              to: toLang,
              length: summaryLen,
              category: ideaCat,
              tone: writeTone,
            },
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Ralat pemprosesan alat AI');
        setOutput(data.text || '');
        logActivity('chat', `Alat AI: ${tab}`, input.trim().slice(0, 80), 'berjaya');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ralat berlaku', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOcrFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => setOcrPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const runOcr = async () => {
    if (!ocrPreview) return;
    setBusy(true);
    setOutput('');
    try {
      const base64 = ocrPreview.split(',')[1];
      const resp = await fetch(apiUrl('/api/ai/vision'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: ocrMime,
          prompt: 'Ekstrak semua teks yang wujud dalam dokumen/imej ini dengan tepat.',
          mode: 'ocr',
          language: settings.language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'OCR gagal');
      setOutput(data.text || '');
      logActivity('camera', 'Imbasan OCR selesai', ocrMime, 'berjaya');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menjalankan OCR', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCalcPress = (btn: string) => {
    setCalcError('');
    if (btn === 'C') {
      setExpr('');
      setCalcResult('');
      return;
    }
    if (btn === '⌫') {
      setExpr((p) => p.slice(0, -1));
      return;
    }
    if (btn === '=') {
      if (!expr.trim()) return;
      try {
        const res = evaluateScientific(expr, useDeg);
        const formatted = String(res);
        setCalcResult(formatted);
        setCalcHistory((prev) => [{ expr, result: formatted }, ...prev].slice(0, 12));
      } catch (err) {
        setCalcError(err instanceof Error ? err.message : 'Ungkapan tidak sah');
      }
      return;
    }
    setExpr((p) => p + btn);
  };

  const copyOut = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const tabs: Array<{ id: ToolTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'translate', label: 'Penterjemah', icon: Languages },
    { id: 'summarize', label: 'Perumus', icon: FileText },
    { id: 'ideas', label: 'Penjana Idea', icon: Lightbulb },
    { id: 'writing', label: 'Penulisan', icon: PenLine },
    { id: 'planner', label: 'Perancangan', icon: ListChecks },
    { id: 'ocr', label: 'Pengimbas OCR', icon: ScanText },
    { id: 'calc', label: 'Kalkulator', icon: Calculator },
    { id: 'search', label: 'Carian Web', icon: Globe },
  ];

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Alatan Harian & Carian Web</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Semua alatan produktiviti pintar termasuk kalkulator saintifik deterministik dan carian web berlandaskan sumber.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setOutput('');
                setSources([]);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                tab === t.id ? 'accent-gradient text-white' : 'surface-panel text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'calc' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2 surface-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--text-secondary)]">Enjin pengiraan matematik tepat (tanpa ramalan AI)</p>
              <button
                onClick={() => setUseDeg((d) => !d)}
                className="px-3 py-1 rounded-lg surface-elevated text-xs font-mono cursor-pointer"
              >
                {useDeg ? 'DEG' : 'RAD'}
              </button>
            </div>
            <div className="surface-elevated rounded-xl p-4 text-right space-y-1 min-h-[84px]">
              <input
                value={expr}
                onChange={(e) => setExpr(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCalcPress('=')}
                placeholder="Contoh: sin(30) + sqrt(16)"
                className="w-full bg-transparent text-right font-mono text-lg outline-none tabular-nums"
              />
              {calcError ? (
                <p className="text-xs text-rose-400">{calcError}</p>
              ) : (
                <p className="font-display text-2xl font-semibold tabular-nums accent-text">
                  {calcResult || '0'}
                </p>
              )}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {CALC_BUTTONS.map((btn) => (
                <button
                  key={btn}
                  onClick={() => handleCalcPress(btn)}
                  className={`h-12 rounded-xl font-mono text-sm font-medium cursor-pointer transition-colors ${
                    btn === '=' ? 'accent-gradient text-white' : 'surface-elevated hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {btn}
                </button>
              ))}
            </div>
          </div>

          <div className="surface-panel rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-semibold">Sejarah Pengiraan</h2>
            {calcHistory.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">Belum ada sejarah pengiraan.</p>
            ) : (
              <div className="space-y-2">
                {calcHistory.map((h, i) => (
                  <button
                    key={i}
                    onClick={() => setExpr(h.expr)}
                    className="w-full text-left surface-elevated rounded-xl p-3 font-mono text-xs tabular-nums cursor-pointer"
                  >
                    <p className="text-[var(--text-secondary)] truncate">{h.expr}</p>
                    <p className="font-semibold text-sm accent-text mt-0.5">= {h.result}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'ocr' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <input ref={ocrInputRef} type="file" accept="image/*" className="hidden" onChange={handleOcrFile} />
            <div
              onClick={() => ocrInputRef.current?.click()}
              className="aspect-video rounded-xl surface-elevated border-dashed flex flex-col items-center justify-center p-4 cursor-pointer overflow-hidden"
            >
              {ocrPreview ? (
                <img src={ocrPreview} alt="Pratonton OCR" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
              ) : (
                <div className="text-center space-y-2 text-[var(--text-secondary)]">
                  <Upload className="w-7 h-7 mx-auto" />
                  <p className="text-sm">Klik untuk memuat naik gambar atau dokumen</p>
                </div>
              )}
            </div>
            <button
              onClick={runOcr}
              disabled={!ocrPreview || busy}
              className="w-full h-11 rounded-xl accent-gradient text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
              Ekstrak Teks (OCR)
            </button>
          </div>
          <div className="surface-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Teks Diekstrak</h2>
              {output && (
                <button onClick={copyOut} className="inline-flex items-center gap-1 text-xs accent-text cursor-pointer">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Salin
                </button>
              )}
            </div>
            <div className="imran-markdown text-sm max-h-96 overflow-y-auto">
              {output ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown> : <p className="text-[var(--text-secondary)]">Hasil bacaan teks akan dipaparkan di sini.</p>}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <form onSubmit={runTool} className="surface-panel rounded-2xl p-5 space-y-3 flex flex-col">
            {tab === 'translate' && (
              <div className="grid grid-cols-2 gap-2">
                <select value={fromLang} onChange={(e) => setFromLang(e.target.value)} className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none">
                  <option>Pengesanan automatik</option>
                  <option>Bahasa Melayu</option>
                  <option>English</option>
                  <option>العربية (Arab)</option>
                  <option>日本語 (Jepun)</option>
                  <option>简体中文 (Cina)</option>
                </select>
                <select value={toLang} onChange={(e) => setToLang(e.target.value)} className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none">
                  <option>Bahasa Melayu</option>
                  <option>English</option>
                  <option>العربية (Arab)</option>
                  <option>日本語 (Jepun)</option>
                  <option>简体中文 (Cina)</option>
                </select>
              </div>
            )}
            {tab === 'summarize' && (
              <select value={summaryLen} onChange={(e) => setSummaryLen(e.target.value)} className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none w-fit">
                <option value="pendek">Ringkasan Pendek</option>
                <option value="sederhana">Ringkasan Sederhana</option>
                <option value="panjang">Ringkasan Terperinci</option>
              </select>
            )}
            {tab === 'ideas' && (
              <select value={ideaCat} onChange={(e) => setIdeaCat(e.target.value)} className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none w-fit">
                <option value="aplikasi">Idea Aplikasi</option>
                <option value="projek">Idea Projek</option>
                <option value="perniagaan">Idea Perniagaan</option>
                <option value="kandungan">Idea Kandungan</option>
                <option value="kreatif">Idea Kreatif</option>
              </select>
            )}
            {tab === 'writing' && (
              <select value={writeTone} onChange={(e) => setWriteTone(e.target.value)} className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none w-fit">
                <option value="profesional">Nada Profesional</option>
                <option value="santai">Nada Santai</option>
                <option value="akademik">Nada Akademik</option>
                <option value="meyakinkan">Nada Meyakinkan</option>
              </select>
            )}
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={8}
              placeholder={
                tab === 'search'
                  ? 'Contoh: Perkembangan terkini tenaga boleh diperbaharui di Malaysia'
                  : 'Masukkan teks atau arahan anda di sini...'
              }
              className="flex-1 rounded-xl surface-elevated p-3.5 text-sm outline-none resize-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="h-11 rounded-xl accent-gradient text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {tab === 'search' ? 'Cari Masa Nyata' : 'Proses Sekarang'}
            </button>
            {tab === 'search' && (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Nota telus: Carian web masa nyata melalui pelayan Gemini memerlukan sambungan internet dan tertakluk pada had kuota API pelayan.
              </p>
            )}
          </form>

          <div className="surface-panel rounded-2xl p-5 space-y-3 flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Hasil</h2>
              {output && (
                <button onClick={copyOut} className="inline-flex items-center gap-1 text-xs accent-text cursor-pointer">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Salin
                </button>
              )}
            </div>
            <div className="imran-markdown text-sm flex-1 overflow-y-auto max-h-[420px]">
              {output ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{output}</ReactMarkdown>
              ) : (
                <p className="text-[var(--text-secondary)]">Hasil akan dipaparkan di sini selepas diproses.</p>
              )}
            </div>
            {sources.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                <p className="text-xs font-medium text-[var(--text-secondary)]">Sumber & Pautan Web:</p>
                <div className="flex flex-wrap gap-2">
                  {sources.map((s) => (
                    <a
                      key={s.url}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs accent-text hover:underline"
                    >
                      {s.title || new URL(s.url).hostname}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import JSZip from 'jszip';
import { Play, Copy, Check, Download, Sparkles, Plus, Trash2, Loader2 } from 'lucide-react';
import { useApp, createId } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import { BRAND_ASSETS } from '../lib/defaults';

const LANGS = ['html', 'javascript', 'python', 'java', 'kotlin', 'css', 'sql', 'c', 'cpp'];

export const CodingView: React.FC = () => {
  const { codeProjects, saveCodeProject, deleteCodeProject, settings, showToast } = useApp();
  const [selectedId, setSelectedId] = useState(codeProjects[0]?.id || '');
  const active = codeProjects.find((p) => p.id === selectedId) || codeProjects[0];

  const [name, setName] = useState(active?.name || 'Projek Baharu');
  const [language, setLanguage] = useState(active?.language || 'html');
  const [code, setCode] = useState(active?.code || '');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiTask, setAiTask] = useState('jana kod baharu');
  const [aiResult, setAiResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const selectProject = (id: string) => {
    const found = codeProjects.find((p) => p.id === id);
    if (!found) return;
    setSelectedId(found.id);
    setName(found.name);
    setLanguage(found.language);
    setCode(found.code);
    setPreviewDoc('');
  };

  const handleNew = () => {
    const id = createId('code');
    saveCodeProject({ id, name: 'Skrip Baharu', language: 'html', code: '<h1>Hai dari IMRAN TASK AI</h1>' });
    setSelectedId(id);
    setName('Skrip Baharu');
    setLanguage('html');
    setCode('<h1>Hai dari IMRAN TASK AI</h1>');
  };

  const handleRunSandbox = () => {
    if (language === 'html') {
      setPreviewDoc(code);
    } else if (language === 'javascript') {
      const escaped = code.replace(/<\/script>/g, '<\\/script>');
      setPreviewDoc(`<!DOCTYPE html><html><body style="background:#07070d;color:#e2e8f0;font-family:monospace;padding:16px;margin:0;"><pre id="out" style="white-space:pre-wrap;"></pre><script>
const out = document.getElementById('out');
const origLog = console.log;
console.log = (...args) => { out.textContent += args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') + '\\n'; };
try { ${escaped} } catch(e) { out.textContent += 'Ralat: ' + e.message; }
</script></body></html>`);
    } else {
      setPreviewDoc(`<!DOCTYPE html><html><body style="background:#07070d;color:#94a3b8;font-family:sans-serif;padding:24px;"><p>Pratonton pelaksanaan pelayar hanya tersedia untuk HTML dan JavaScript. Untuk ${language}, gunakan pembantu AI atau muat turun projek ZIP.</p></body></html>`);
    }
  };

  const handleAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() && !code.trim()) return;
    setBusy(true);
    setAiResult('');
    try {
      const resp = await fetch(apiUrl('/api/ai/tool'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: 'coding',
          input: `Arahan: ${aiPrompt || aiTask}\n\nKod semasa:\n${code}`,
          options: { codeLang: language, task: aiTask },
          language: settings.language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal menjana kod');
      const text = String(data.text || '');
      setAiResult(text);
      const codeMatch = text.match(/```[a-zA-Z0-9]*\n([\s\S]*?)```/);
      if (codeMatch && codeMatch[1]) {
        setCode(codeMatch[1].trim());
        saveCodeProject({ id: active?.id || createId('code'), name, language, code: codeMatch[1].trim() });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ralat enjin kod', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    const extMap: Record<string, string> = { html: 'html', javascript: 'js', python: 'py', java: 'java', kotlin: 'kt', css: 'css', sql: 'sql', c: 'c', cpp: 'cpp' };
    const ext = extMap[language] || 'txt';
    zip.file(`${name.toLowerCase().replace(/\s+/g, '-')}.${ext}`, code);
    zip.file('README.md', `# ${name}\n\nDijana dengan IMRAN TASK AI (${language}).\n`);
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/\s+/g, '-')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="relative rounded-2xl overflow-hidden surface-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <img src={BRAND_ASSETS.codingStudio} alt="Coding Studio" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="relative z-10">
          <h1 className="font-display text-2xl font-semibold">Enjin Pengekodan AI</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Tulis, semak, jalankan HTML/JS dalam sandbox terpencil dan muat turun projek ZIP.
          </p>
        </div>
        <div className="relative z-10 flex gap-2">
          <button onClick={handleNew} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-elevated text-xs font-medium cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Projek Baharu
          </button>
          <button onClick={handleDownloadZip} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Muat Turun ZIP
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-stretch">
        {/* Saved Projects */}
        <div className="surface-panel rounded-2xl p-3 space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)] px-2 pt-1">Projek Disimpan</p>
          {codeProjects.map((p) => (
            <div key={p.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl ${p.id === active?.id ? 'accent-soft-bg' : 'hover:bg-white/5'}`}>
              <button onClick={() => selectProject(p.id)} className="text-left min-w-0 flex-1 cursor-pointer">
                <p className="text-xs font-medium truncate">{p.name}</p>
                <p className="text-[11px] font-mono text-[var(--text-secondary)]">{p.language}</p>
              </button>
              <button onClick={() => deleteCodeProject(p.id)} className="p-1 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Editor + AI Controls */}
        <div className="lg:col-span-3 space-y-4">
          <div className="surface-panel rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} className="flex-1 min-w-[160px] h-9 rounded-lg surface-elevated px-3 text-sm outline-none" />
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="h-9 rounded-lg surface-elevated px-3 text-xs font-mono outline-none">
                {LANGS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <button onClick={() => saveCodeProject({ id: active?.id || createId('code'), name, language, code })} className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium cursor-pointer">
                Simpan
              </button>
              <button onClick={async () => { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="h-9 px-3 rounded-lg surface-elevated text-xs inline-flex items-center gap-1 cursor-pointer">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />} Salin
              </button>
              <button onClick={handleRunSandbox} className="h-9 px-4 rounded-lg accent-gradient text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                <Play className="w-3.5 h-3.5" /> Jalankan Sandbox
              </button>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              rows={13}
              className="w-full rounded-xl bg-[#070910] text-slate-100 border border-[var(--border-subtle)] p-4 font-mono text-xs leading-relaxed outline-none"
            />
          </div>

          <form onSubmit={handleAI} className="surface-panel rounded-2xl p-4 flex flex-wrap gap-2">
            <select value={aiTask} onChange={(e) => setAiTask(e.target.value)} className="h-10 rounded-xl surface-elevated px-3 text-xs outline-none">
              <option value="jana kod baharu">Jana kod baharu</option>
              <option value="baiki ralat & bug">Baiki ralat & bug</option>
              <option value="terangkan kod">Terangkan kod</option>
              <option value="optimumkan prestasi">Optimumkan kod</option>
            </select>
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Contoh: Bina kalkulator BMI responsif..."
              className="flex-1 min-w-[200px] h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
            <button type="submit" disabled={busy} className="h-10 px-4 rounded-xl accent-gradient text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Proses AI
            </button>
          </form>

          {previewDoc && (
            <div className="surface-panel rounded-2xl p-3 space-y-2">
              <p className="text-xs font-medium text-[var(--text-secondary)] px-1">Pratonton Sandbox Selamat (terpencil)</p>
              <iframe title="Sandbox Preview" sandbox="allow-scripts" srcDoc={previewDoc} className="w-full h-64 rounded-xl border border-[var(--border-subtle)] bg-[#07070d]" />
            </div>
          )}

          {aiResult && (
            <div className="surface-panel rounded-2xl p-4 text-xs whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
              {aiResult}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

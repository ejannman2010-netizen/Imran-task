import React, { useState } from 'react';
import JSZip from 'jszip';
import { FilePlus2, Download, Trash2, Loader2, Printer, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import type { GeneratedFile } from '../types';

const EXTENSIONS = ['txt', 'md', 'pdf', 'docx', 'xlsx', 'csv', 'pptx', 'html', 'css', 'js', 'py', 'java', 'json', 'zip'];

const MIME_MAP: Record<string, string> = {
  txt: 'text/plain',
  md: 'text/markdown',
  csv: 'text/csv',
  json: 'application/json',
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  py: 'text/x-python',
  java: 'text/x-java-source',
  docx: 'application/msword',
  xlsx: 'application/vnd.ms-excel',
  pptx: 'application/json',
  pdf: 'text/plain',
  zip: 'application/zip',
};

export const FilesView: React.FC = () => {
  const { files, addFile, updateFile, deleteFile, settings, showToast } = useApp();
  const [name, setName] = useState('laporan-projek');
  const [ext, setExt] = useState('md');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(files[0]?.id || null);

  const selected = files.find((f) => f.id === selectedId) || null;

  const generateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !name.trim()) return;
    setBusy(true);
    try {
      const resp = await fetch(apiUrl('/api/ai/file'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          extension: ext,
          fileName: name.trim(),
          language: settings.language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal menjana fail');
      const created = addFile({
        name: name.trim().replace(/\.[^.]+$/, ''),
        extension: ext,
        mimeType: MIME_MAP[ext] || 'text/plain',
        content: String(data.content || ''),
      });
      setSelectedId(created.id);
      setPrompt('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ralat penciptaan fail', 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadFile = async (f: GeneratedFile) => {
    if (f.extension === 'zip') {
      const zip = new JSZip();
      zip.file(`${f.name}.txt`, f.content);
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${f.name}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const targetExt = f.extension === 'docx' ? 'doc' : f.extension === 'xlsx' ? 'csv' : f.extension;
    const blob = new Blob([f.content], { type: f.mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${f.name}.${targetExt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printAsPdf = (f: GeneratedFile) => {
    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) {
      showToast('Pop-up disekat pelayar. Muat turun fail sebagai teks terlebih dahulu.', 'warning');
      return;
    }
    win.document.write(
      `<!DOCTYPE html><html><head><title>${f.name}</title><style>body{font-family:system-ui,sans-serif;padding:40px;line-height:1.65;color:#111;white-space:pre-wrap;}</style></head><body><h1>${f.name}</h1><hr/>${f.content.replace(/</g, '&lt;')}</body></html>`
    );
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Pencipta & Pustaka Fail</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Jana dokumen, kod, hamparan data, slaid JSON dan arkib ZIP sebenar untuk dimuat turun.
        </p>
      </div>

      <form onSubmit={generateFile} className="surface-panel rounded-2xl p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama fail (tanpa sambungan)" required className="sm:col-span-2 h-10 rounded-xl surface-elevated px-3 text-sm outline-none" />
          <select value={ext} onChange={(e) => setExt(e.target.value)} className="h-10 rounded-xl surface-elevated px-3 text-sm font-mono uppercase outline-none">
            {EXTENSIONS.map((x) => (
              <option key={x} value={x}>.{x}</option>
            ))}
          </select>
        </div>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} required placeholder="Contoh: Bina jadual CSV perbelanjaan bulanan keluarga dengan 8 kategori..." className="w-full rounded-xl surface-elevated p-3 text-sm outline-none" />
        <button type="submit" disabled={busy} className="h-11 px-5 rounded-xl accent-gradient text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus2 className="w-4 h-4" />}
          Jana Fail
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="surface-panel rounded-2xl p-3 space-y-1.5 max-h-[460px] overflow-y-auto">
          <p className="text-xs font-semibold text-[var(--text-secondary)] px-2 py-1">Pustaka Fail ({files.length})</p>
          {files.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] px-2 py-6 text-center">Belum ada fail dijana.</p>
          ) : (
            files.map((f) => (
              <div key={f.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl ${f.id === selectedId ? 'accent-soft-bg' : 'hover:bg-white/5'}`}>
                <button onClick={() => setSelectedId(f.id)} className="text-left min-w-0 flex-1 cursor-pointer">
                  <p className="text-xs font-medium truncate">{f.name}.{f.extension}</p>
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">{f.sizeBytes} B</p>
                </button>
                <button onClick={() => deleteFile(f.id)} className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-2 surface-panel rounded-2xl p-4 space-y-3">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={selected.name}
                  onChange={(e) => updateFile(selected.id, { name: e.target.value })}
                  className="h-9 rounded-lg surface-elevated px-3 text-sm font-medium outline-none"
                />
                <div className="flex items-center gap-2">
                  {selected.extension === 'pdf' && (
                    <button onClick={() => printAsPdf(selected)} className="h-9 px-3 rounded-lg surface-elevated text-xs inline-flex items-center gap-1.5 cursor-pointer">
                      <Printer className="w-3.5 h-3.5" /> Cetak PDF
                    </button>
                  )}
                  <button onClick={() => downloadFile(selected)} className="h-9 px-4 rounded-lg accent-gradient text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                    <Download className="w-3.5 h-3.5" /> Muat Turun
                  </button>
                </div>
              </div>
              <textarea
                value={selected.content}
                onChange={(e) => updateFile(selected.id, { content: e.target.value })}
                rows={15}
                className="w-full rounded-xl bg-[#070910] text-slate-100 border border-[var(--border-subtle)] p-4 font-mono text-xs outline-none"
              />
              <p className="text-[11px] text-[var(--text-secondary)] inline-flex items-center gap-1.5">
                <Save className="w-3.5 h-3.5" /> Perubahan disimpan secara automatik dalam pustaka.
              </p>
            </>
          ) : (
            <p className="text-sm text-[var(--text-secondary)] py-12 text-center">
              Pilih atau jana fail untuk melihat pratonton dan menyunting kandungan.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import { Plus, Search, Trash2, Edit3, Download, Upload, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FACT_TYPE_LABELS, MEMORY_CATEGORY_LABELS } from '../lib/defaults';
import type { MemoryCategory, MemoryFactType, MemoryItem } from '../types';

export const MemoryView: React.FC = () => {
  const { memories, addMemory, updateMemory, deleteMemory, importMemories, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('personal');
  const [factType, setFactType] = useState<MemoryFactType>('fakta');
  const [source, setSource] = useState('Input manual pengguna');
  const [keywords, setKeywords] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((m) => {
      if (catFilter !== 'all' && m.category !== catFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.keywords.toLowerCase().includes(q) ||
        m.source.toLowerCase().includes(q)
      );
    });
  }, [memories, search, catFilter]);

  const resetForm = () => {
    setTitle('');
    setContent('');
    setCategory('personal');
    setFactType('fakta');
    setSource('Input manual pengguna');
    setKeywords('');
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    if (editId) {
      updateMemory(editId, { title: title.trim(), content: content.trim(), category, factType, source: source.trim(), keywords: keywords.trim() });
      showToast('Memori dikemas kini.', 'success');
    } else {
      addMemory({ title: title.trim(), content: content.trim(), category, factType, source: source.trim(), keywords: keywords.trim() });
    }
    resetForm();
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(memories, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imran-memory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          importMemories(parsed as MemoryItem[]);
        } else {
          showToast('Format JSON memori tidak sah.', 'error');
        }
      } catch {
        showToast('Gagal membaca fail sandaran memori.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Memori Jangka Panjang</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Urus fakta yang disimpan, andaian dan perkara belum diketahui dengan kawalan penuh anda.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
          <button
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-panel text-xs font-medium cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Import
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-panel text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Eksport
          </button>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Simpan Memori
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="surface-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">{editId ? 'Edit Memori' : 'Tambah Memori Baharu'}</h2>
            <button type="button" onClick={resetForm} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tajuk memori"
              required
              className="sm:col-span-1 h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              {Object.entries(MEMORY_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select
              value={factType}
              onChange={(e) => setFactType(e.target.value as MemoryFactType)}
              className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            >
              {Object.entries(FACT_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Isi kandungan memori..."
            rows={3}
            required
            className="w-full rounded-xl surface-elevated p-3 text-sm outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Kata kunci (pisahkan dengan ruang)"
              className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
            <input
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Sumber memori"
              className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="px-4 py-2 rounded-xl surface-elevated text-xs cursor-pointer">
              Batal
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
              <Check className="w-3.5 h-3.5" /> Simpan
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari berdasarkan kata kunci, konteks atau sumber..."
            className="w-full h-10 rounded-xl surface-panel pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-10 rounded-xl surface-panel px-3 text-sm outline-none"
        >
          <option value="all">Semua Kategori ({memories.length})</option>
          {Object.entries(MEMORY_CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-panel rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm text-[var(--text-secondary)]">Tiada memori ditemui untuk penapis ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((m) => (
            <div key={m.id} className="surface-panel rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-sm">{m.title}</h3>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setEditId(m.id);
                        setTitle(m.title);
                        setContent(m.content);
                        setCategory(m.category);
                        setFactType(m.factType);
                        setSource(m.source);
                        setKeywords(m.keywords);
                        setShowForm(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteMemory(m.id)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{m.content}</p>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-x-2 gap-y-1">
                <span>{MEMORY_CATEGORY_LABELS[m.category]}</span>
                <span>·</span>
                <span className={m.factType === 'fakta' ? 'text-emerald-400' : m.factType === 'andaian' ? 'text-amber-400' : 'text-slate-400'}>
                  {FACT_TYPE_LABELS[m.factType]}
                </span>
                <span>·</span>
                <span>Sumber: {m.source}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

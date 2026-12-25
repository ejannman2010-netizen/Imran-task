import React, { useMemo, useState } from 'react';
import { Plus, Trash2, CheckSquare, Square, BellRing, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { TaskPriority, TaskRecurrence } from '../types';

export const TasksView: React.FC = () => {
  const { tasks, addTask, updateTask, deleteTask } = useApp();
  const [filter, setFilter] = useState<'aktif' | 'semua' | 'harian' | 'mingguan' | 'bulanan' | 'selesai'>('aktif');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueTime, setDueTime] = useState('09:00');
  const [priority, setPriority] = useState<TaskPriority>('sederhana');
  const [category, setCategory] = useState('Kerja');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('sekali');
  const [followUp, setFollowUp] = useState(true);

  const today = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'aktif') return !t.completed;
      if (filter === 'selesai') return t.completed;
      if (filter === 'harian' || filter === 'mingguan' || filter === 'bulanan') return t.recurrence === filter;
      return true;
    });
  }, [tasks, filter]);

  const overdueCount = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      notes: notes.trim(),
      dueDate,
      dueTime,
      priority,
      category: category.trim() || 'Umum',
      recurrence,
      followUp,
      completed: false,
    });
    setTitle('');
    setNotes('');
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Tugasan & Peringatan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Tugasan hanya ditanda selesai apabila anda mengesahkannya secara langsung.
          </p>
        </div>
        {overdueCount > 0 && (
          <div className="inline-flex items-center gap-2 text-xs text-amber-400 font-medium">
            <AlertTriangle className="w-4 h-4" />
            <span className="tabular-nums">{overdueCount} tugasan melepasi tarikh akhir</span>
          </div>
        )}
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAdd} className="surface-panel rounded-2xl p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Apa yang perlu disiapkan?"
            required
            className="md:col-span-2 h-11 rounded-xl surface-elevated px-3.5 text-sm outline-none"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Kategori"
            className="h-11 rounded-xl surface-elevated px-3.5 text-sm outline-none"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none tabular-nums"
          />
          <input
            type="time"
            value={dueTime}
            onChange={(e) => setDueTime(e.target.value)}
            className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none tabular-nums"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
          >
            <option value="rendah">Keutamaan Rendah</option>
            <option value="sederhana">Keutamaan Sederhana</option>
            <option value="tinggi">Keutamaan Tinggi</option>
            <option value="kritikal">Keutamaan Kritikal</option>
          </select>
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
            className="h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
          >
            <option value="sekali">Sekali sahaja</option>
            <option value="harian">Ulang harian</option>
            <option value="mingguan">Ulang mingguan</option>
            <option value="bulanan">Ulang bulanan</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={followUp}
              onChange={(e) => setFollowUp(e.target.checked)}
              className="accent-violet-500"
            />
            Aktifkan peringatan susulan (follow-up) jika belum selesai
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl accent-gradient text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Tugasan
          </button>
        </div>
      </form>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl surface-panel w-fit">
        {(
          [
            { id: 'aktif', label: 'Aktif' },
            { id: 'harian', label: 'Harian' },
            { id: 'mingguan', label: 'Mingguan' },
            { id: 'bulanan', label: 'Bulanan' },
            { id: 'selesai', label: 'Selesai' },
            { id: 'semua', label: 'Semua' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              filter === tab.id ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="surface-panel rounded-2xl divide-y divide-[var(--border-subtle)]">
        {filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--text-secondary)]">
            Tiada tugasan dalam paparan ini.
          </p>
        ) : (
          filtered.map((t) => {
            const overdue = !t.completed && t.dueDate && t.dueDate < today;
            return (
              <div key={t.id} className="p-4 flex items-start gap-3">
                <button
                  onClick={() => updateTask(t.id, { completed: !t.completed })}
                  className="mt-0.5 cursor-pointer shrink-0"
                  aria-label="Tanda selesai"
                >
                  {t.completed ? (
                    <CheckSquare className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Square className="w-5 h-5 text-[var(--text-secondary)]" />
                  )}
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className={`text-sm font-medium ${t.completed ? 'line-through text-[var(--text-secondary)]' : ''}`}>
                    {t.title}
                  </p>
                  {t.notes && <p className="text-xs text-[var(--text-secondary)]">{t.notes}</p>}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                    <span>{t.category}</span>
                    <span>·</span>
                    <span className={overdue ? 'text-amber-400 font-medium' : ''}>
                      {t.dueDate || 'Tiada tarikh'} {t.dueTime}
                      {overdue ? ' (Lewat)' : ''}
                    </span>
                    <span>·</span>
                    <span className="capitalize">{t.priority}</span>
                    <span>·</span>
                    <span className="capitalize">{t.recurrence}</span>
                    {t.followUp && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 accent-text">
                          <BellRing className="w-3 h-3" /> Susulan
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteTask(t.id)}
                  className="p-2 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

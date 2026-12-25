import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

const DAYS_MS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
const MONTHS_MS = [
  'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
  'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember',
];

export const CalendarView: React.FC = () => {
  const { events, tasks, addEvent, deleteEvent } = useApp();
  const [cursor, setCursor] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const days = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const cells: Array<string | null> = [];
    for (let i = 0; i < first; i++) cells.push(null);
    for (let d = 1; d <= total; d++) {
      cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [year, month]);

  const dayEvents = events.filter((e) => e.date === selectedDate);
  const dayTasks = tasks.filter((t) => t.dueDate === selectedDate);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addEvent({
      title: title.trim(),
      description: description.trim(),
      date: selectedDate,
      startTime,
      endTime,
      location: location.trim(),
      reminderMinutes: 15,
    });
    setTitle('');
    setLocation('');
    setDescription('');
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Kalendar & Jadual</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Lihat acara dan tarikh akhir tugasan dalam satu paparan bulanan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Month Grid */}
        <div className="lg:col-span-2 surface-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">
              {MONTHS_MS[month]} {year}
            </h2>
            <div className="flex gap-1.5">
              <button
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="p-2 rounded-lg surface-elevated cursor-pointer"
                aria-label="Bulan sebelum"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="p-2 rounded-lg surface-elevated cursor-pointer"
                aria-label="Bulan seterusnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs text-[var(--text-secondary)]">
            {DAYS_MS.map((d) => (
              <div key={d} className="py-1.5 font-medium">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {days.map((iso, i) => {
              if (!iso) return <div key={`empty_${i}`} />;
              const countEvt = events.filter((e) => e.date === iso).length;
              const countTask = tasks.filter((t) => t.dueDate === iso && !t.completed).length;
              const active = iso === selectedDate;
              return (
                <button
                  key={iso}
                  onClick={() => setSelectedDate(iso)}
                  className={`h-14 rounded-xl p-1.5 flex flex-col items-center justify-between text-xs tabular-nums transition-colors cursor-pointer ${
                    active ? 'accent-gradient text-white font-semibold' : 'surface-elevated hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <span>{Number(iso.slice(-2))}</span>
                  {(countEvt > 0 || countTask > 0) && (
                    <span className={`text-[10px] ${active ? 'text-white/90' : 'accent-text'}`}>
                      {countEvt + countTask} item
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda */}
        <div className="surface-panel rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold tabular-nums">Agenda {selectedDate}</h3>

          <form onSubmit={handleAdd} className="space-y-2.5 border-b border-[var(--border-subtle)] pb-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tajuk acara baharu"
              required
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none tabular-nums"
              />
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-9 rounded-xl surface-elevated px-2.5 text-xs outline-none tabular-nums"
              />
            </div>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokasi (pilihan)"
              className="w-full h-9 rounded-xl surface-elevated px-3 text-xs outline-none"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl accent-gradient text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Acara
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {dayEvents.map((evt) => (
              <div key={evt.id} className="surface-elevated rounded-xl p-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{evt.title}</p>
                  <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {evt.startTime} – {evt.endTime} {evt.location ? `· ${evt.location}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => deleteEvent(evt.id)}
                  className="p-1.5 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {dayTasks.map((t) => (
              <div key={t.id} className="surface-elevated rounded-xl p-3">
                <p className="text-xs accent-text font-medium">Tugasan Tarikh Akhir</p>
                <p className={`text-sm ${t.completed ? 'line-through text-[var(--text-secondary)]' : ''}`}>{t.title}</p>
              </div>
            ))}
            {dayEvents.length === 0 && dayTasks.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)] text-center py-4">
                Tiada acara atau tugasan pada tarikh ini.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

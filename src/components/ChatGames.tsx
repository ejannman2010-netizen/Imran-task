import React, { useMemo, useState } from 'react';
import { RotateCcw, Trophy, ArrowLeft } from 'lucide-react';

type GameKind = 'menu' | 'kuiz' | 'matematik' | 'betul_salah' | 'teka_kata' | 'cerita' | 'memori';

const QUIZ_BANK = [
  {
    q: 'Apakah ibu negara Malaysia?',
    opts: ['Putrajaya', 'Kuala Lumpur', 'Johor Bahru', 'Pulau Pinang'],
    ans: 1,
  },
  {
    q: 'Berapakah bilangan planet utama dalam Sistem Suria?',
    opts: ['7', '8', '9', '10'],
    ans: 1,
  },
  {
    q: 'Bahasa pengaturcaraan manakah digunakan secara rasmi untuk Android moden?',
    opts: ['Swift', 'Kotlin', 'Ruby', 'COBOL'],
    ans: 1,
  },
  {
    q: 'Simbol kimia bagi air ialah?',
    opts: ['CO2', 'H2O', 'O2', 'NaCl'],
    ans: 1,
  },
];

const TF_BANK = [
  { q: 'Matahari ialah sejenis bintang.', ans: true },
  { q: '1 kilobait bersamaan tepat 500 bait.', ans: false },
  { q: 'HTML ialah bahasa penanda untuk struktur halaman web.', ans: true },
  { q: 'Cahaya bergerak lebih perlahan daripada bunyi.', ans: false },
];

const WORD_BANK = [
  { word: 'KOMPUTER', hint: 'Peranti elektronik pemprosesan data' },
  { word: 'KALENDAR', hint: 'Jadual tarikh, bulan dan acara' },
  { word: 'APLIKASI', hint: 'Perisian untuk telefon atau komputer' },
  { word: 'MEMORI', hint: 'Tempat menyimpan maklumat dan ingatan' },
];

const STORY_NODES: Record<
  string,
  { text: string; choices: Array<{ label: string; next: string }> }
> = {
  start: {
    text: 'Anda terjumpa sebuah konsol misteri di makmal sekolah. Skrin memaparkan dua pilihan protokol. Apa tindakan anda?',
    choices: [
      { label: 'Aktifkan imbasan diagnostik', next: 'scan' },
      { label: 'Cari buku log jurutera', next: 'log' },
    ],
  },
  scan: {
    text: 'Imbasan menemui peta digital menuju ke Bilik Arkib Bawah Tanah. Pintu berkunci kod ringkas.',
    choices: [
      { label: 'Buka dengan kunci kad penyelidikan', next: 'win_smart' },
      { label: 'Lapor dahulu kepada penyelaras', next: 'win_safe' },
    ],
  },
  log: {
    text: 'Buku log mengandungi nota tentang sistem solar sandaran yang perlu dihidupkan sebelum ribut.',
    choices: [
      { label: 'Hidupkan panel sandaran', next: 'win_safe' },
      { label: 'Semak sambungan kabel dahulu', next: 'win_smart' },
    ],
  },
  win_smart: {
    text: 'Tahniah! Keputusan teliti anda berjaya memulihkan arkib digital dengan skor penuh.',
    choices: [],
  },
  win_safe: {
    text: 'Syabas! Prosedur keselamatan anda menyelamatkan seluruh makmal tanpa gangguan.',
    choices: [],
  },
};

const MEMORY_SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const ChatGames: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [game, setGame] = useState<GameKind>('menu');
  const [score, setScore] = useState(0);
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState('');

  // Math state
  const [mathLevel, setMathLevel] = useState(1);
  const [mathInput, setMathInput] = useState('');
  const [mathPair, setMathPair] = useState(() => ({ a: 12, b: 7, op: '+' }));

  // Word state
  const [wordGuess, setWordGuess] = useState('');

  // Story state
  const [storyNode, setStoryNode] = useState('start');

  // Memory state
  const [cards, setCards] = useState<string[]>(() =>
    [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].sort(() => Math.random() - 0.5)
  );
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const scrambled = useMemo(() => {
    const w = WORD_BANK[idx % WORD_BANK.length].word;
    return w
      .split('')
      .sort(() => 0.5 - Math.random())
      .join('');
  }, [idx]);

  const resetAll = (target: GameKind) => {
    setGame(target);
    setScore(0);
    setIdx(0);
    setFeedback('');
    setMathLevel(1);
    setMathInput('');
    setMathPair({ a: 8 + Math.floor(Math.random() * 12), b: 3 + Math.floor(Math.random() * 9), op: '+' });
    setWordGuess('');
    setStoryNode('start');
    setCards([...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].sort(() => Math.random() - 0.5));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  };

  const nextMath = (nextLv: number) => {
    const range = 10 + nextLv * 6;
    const ops = nextLv > 2 ? ['+', '-', '×'] : ['+', '-'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    const a = 2 + Math.floor(Math.random() * range);
    const b = 2 + Math.floor(Math.random() * Math.max(4, Math.floor(range / 2)));
    setMathPair({ a, b, op });
  };

  const checkMath = (e: React.FormEvent) => {
    e.preventDefault();
    const expected =
      mathPair.op === '+'
        ? mathPair.a + mathPair.b
        : mathPair.op === '-'
          ? mathPair.a - mathPair.b
          : mathPair.a * mathPair.b;
    if (Number(mathInput) === expected) {
      const nextLv = mathLevel + 1;
      setScore((s) => s + 10);
      setMathLevel(nextLv);
      setFeedback('Betul! +10 mata.');
      nextMath(nextLv);
    } else {
      setFeedback(`Kurang tepat. Jawapan ialah ${expected}.`);
      nextMath(mathLevel);
    }
    setMathInput('');
  };

  const handleCardClick = (i: number) => {
    if (flipped.length === 2 || flipped.includes(i) || matched.includes(i)) return;
    const next = [...flipped, i];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [first, second] = next;
      if (cards[first] === cards[second]) {
        setMatched((m) => [...m, first, second]);
        setScore((s) => s + 15);
        setFlipped([]);
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="surface-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          {game !== 'menu' && (
            <button
              onClick={() => setGame('menu')}
              className="p-1.5 rounded-lg surface-elevated cursor-pointer"
              aria-label="Kembali ke menu permainan"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <h3 className="font-display text-base font-semibold">Permainan Mini dalam Chat</h3>
        </div>
        <div className="flex items-center gap-3">
          {game !== 'menu' && (
            <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums accent-text">
              <Trophy className="w-3.5 h-3.5" />
              {score}
            </span>
          )}
          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 rounded-lg surface-elevated cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>

      {game === 'menu' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'kuiz', title: 'Kuiz Pantas', desc: 'Pilihan A–D' },
            { id: 'betul_salah', title: 'Betul / Salah', desc: 'Fakta ringkas' },
            { id: 'matematik', title: 'Matematik', desc: 'Skor & tahap' },
            { id: 'teka_kata', title: 'Teka Perkataan', desc: 'Susun huruf' },
            { id: 'cerita', title: 'Pilih Cerita', desc: 'Pengembaraan teks' },
            { id: 'memori', title: 'Memori Kad', desc: 'Padankan pasangan' },
          ].map((g) => (
            <button
              key={g.id}
              onClick={() => resetAll(g.id as GameKind)}
              className="text-left p-3.5 rounded-xl surface-elevated hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <p className="font-medium text-sm">{g.title}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{g.desc}</p>
            </button>
          ))}
        </div>
      )}

      {game === 'kuiz' && (
        <div className="space-y-3">
          {idx < QUIZ_BANK.length ? (
            <>
              <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                Soalan {idx + 1} / {QUIZ_BANK.length}
              </p>
              <p className="text-sm font-medium">{QUIZ_BANK[idx].q}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUIZ_BANK[idx].opts.map((opt, i) => (
                  <button
                    key={opt}
                    onClick={() => {
                      if (i === QUIZ_BANK[idx].ans) {
                        setScore((s) => s + 25);
                        setFeedback('Tepat sekali! +25 mata.');
                      } else {
                        setFeedback(`Kurang tepat. Jawapan: ${QUIZ_BANK[idx].opts[QUIZ_BANK[idx].ans]}.`);
                      }
                      setIdx((x) => x + 1);
                    }}
                    className="text-left px-3.5 py-2.5 rounded-xl surface-elevated hover:border-[var(--accent-primary)] text-sm cursor-pointer"
                  >
                    {String.fromCharCode(65 + i)}. {opt}
                  </button>
                ))}
              </div>
              {feedback && <p className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
            </>
          ) : (
            <div className="text-center py-4 space-y-3">
              <p className="font-display text-lg font-semibold">Tamat! Skor akhir: {score} / 100</p>
              <button onClick={() => resetAll('kuiz')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Main Semula
              </button>
            </div>
          )}
        </div>
      )}

      {game === 'betul_salah' && (
        <div className="space-y-3">
          {idx < TF_BANK.length ? (
            <>
              <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                Pernyataan {idx + 1} / {TF_BANK.length}
              </p>
              <p className="text-sm font-medium">{TF_BANK[idx].q}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {[true, false].map((val) => (
                  <button
                    key={String(val)}
                    onClick={() => {
                      if (val === TF_BANK[idx].ans) {
                        setScore((s) => s + 25);
                        setFeedback('Tepat! +25 mata.');
                      } else {
                        setFeedback('Kurang tepat.');
                      }
                      setIdx((x) => x + 1);
                    }}
                    className="py-2.5 rounded-xl surface-elevated hover:border-[var(--accent-primary)] text-sm font-medium cursor-pointer"
                  >
                    {val ? 'Betul' : 'Salah'}
                  </button>
                ))}
              </div>
              {feedback && <p className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
            </>
          ) : (
            <div className="text-center py-4 space-y-3">
              <p className="font-display text-lg font-semibold">Tamat! Skor: {score} / 100</p>
              <button onClick={() => resetAll('betul_salah')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Main Semula
              </button>
            </div>
          )}
        </div>
      )}

      {game === 'matematik' && (
        <form onSubmit={checkMath} className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">Tahap {mathLevel}</p>
          <p className="font-display text-2xl font-semibold tabular-nums">
            {mathPair.a} {mathPair.op} {mathPair.b} = ?
          </p>
          <div className="flex gap-2">
            <input
              type="number"
              value={mathInput}
              onChange={(e) => setMathInput(e.target.value)}
              placeholder="Taip jawapan"
              className="flex-1 h-10 rounded-xl surface-elevated px-3 text-sm outline-none tabular-nums"
              required
            />
            <button type="submit" className="px-4 h-10 rounded-xl accent-gradient text-white text-sm font-medium cursor-pointer">
              Semak
            </button>
          </div>
          {feedback && <p className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
        </form>
      )}

      {game === 'teka_kata' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const target = WORD_BANK[idx % WORD_BANK.length].word;
            if (wordGuess.trim().toUpperCase() === target) {
              setScore((s) => s + 20);
              setFeedback(`Tahniah! Jawapan betul: ${target}`);
              setIdx((x) => x + 1);
            } else {
              setFeedback('Belum tepat, cuba lagi!');
            }
            setWordGuess('');
          }}
          className="space-y-3"
        >
          <p className="text-xs text-[var(--text-secondary)]">Petunjuk: {WORD_BANK[idx % WORD_BANK.length].hint}</p>
          <p className="font-mono text-xl font-semibold tracking-[0.22em]">{scrambled}</p>
          <div className="flex gap-2">
            <input
              value={wordGuess}
              onChange={(e) => setWordGuess(e.target.value)}
              placeholder="Taip perkataan sebenar"
              className="flex-1 h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
            <button type="submit" className="px-4 h-10 rounded-xl accent-gradient text-white text-sm font-medium cursor-pointer">
              Teka
            </button>
          </div>
          {feedback && <p className="text-xs text-[var(--text-secondary)]">{feedback}</p>}
        </form>
      )}

      {game === 'cerita' && (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed">{STORY_NODES[storyNode].text}</p>
          {STORY_NODES[storyNode].choices.length > 0 ? (
            <div className="grid gap-2">
              {STORY_NODES[storyNode].choices.map((c) => (
                <button
                  key={c.label}
                  onClick={() => {
                    setStoryNode(c.next);
                    setScore((s) => s + 15);
                  }}
                  className="text-left px-4 py-2.5 rounded-xl surface-elevated hover:border-[var(--accent-primary)] text-sm cursor-pointer"
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => resetAll('cerita')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> Mula Semula Cerita
            </button>
          )}
        </div>
      )}

      {game === 'memori' && (
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
            Langkah: {moves} · Dipadankan: {matched.length / 2} / {MEMORY_SYMBOLS.length}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {cards.map((sym, i) => {
              const revealed = flipped.includes(i) || matched.includes(i);
              return (
                <button
                  key={i}
                  onClick={() => handleCardClick(i)}
                  className={`h-14 rounded-xl font-display text-lg font-semibold transition-all cursor-pointer ${
                    revealed
                      ? 'accent-gradient text-white'
                      : 'surface-elevated text-[var(--text-secondary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  {revealed ? sym : '?'}
                </button>
              );
            })}
          </div>
          {matched.length === cards.length && (
            <button onClick={() => resetAll('memori')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl accent-gradient text-white text-xs font-medium cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" /> Main Semula
            </button>
          )}
        </div>
      )}
    </div>
  );
};

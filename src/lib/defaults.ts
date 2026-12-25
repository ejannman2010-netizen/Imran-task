import type {
  CodeProject,
  ConnectorItem,
  UserSettings,
  MemoryItem,
  TaskItem,
  CalendarEvent,
  ActivityLog,
} from '../types';

export const BRAND_ASSETS = {
  heroBanner: '/src/assets/images/imran_hero_banner_1798180635675.jpg',
  orbAvatar: '/src/assets/images/imran_orb_avatar_1798180636523.jpg',
  creativeSample: '/src/assets/images/imran_creative_sample_1798180634989.jpg',
  codingStudio: '/src/assets/images/imran_coding_studio_1798180636469.jpg',
};

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Pengguna Imran',
  language: 'ms',
  themePreset: 'black-purple',
  colorMode: 'dark',
  customAccent: '#8b5cf6',
  personality: 'adaptif',
  reasoningMode: 'biasa',
  voiceGender: 'lelaki',
  voiceName: 'Charon',
  voiceRate: 1.0,
  voicePitch: 1.0,
  autoMemory: false,
  floatingEnabled: true,
  floatingEdgeEffect: 'rainbow',
  notificationsEnabled: true,
  offlineCache: true,
};

export const VOICE_OPTIONS = [
  { id: 'Charon', label: 'Imran Klasik (Lelaki · Tenang)', gender: 'lelaki' as const },
  { id: 'Fenrir', label: 'Imran Tegas (Lelaki · Jelas)', gender: 'lelaki' as const },
  { id: 'Puck', label: 'Imran Ceria (Lelaki · Dinamik)', gender: 'lelaki' as const },
  { id: 'Kore', label: 'Imran Harmoni (Perempuan · Profesional)', gender: 'perempuan' as const },
  { id: 'Zephyr', label: 'Imran Lembut (Perempuan · Mesra)', gender: 'perempuan' as const },
];

export const INITIAL_CONNECTORS: ConnectorItem[] = [
  {
    id: 'notifications',
    name: 'Notifikasi Pelayar & PWA',
    description: 'Peringatan tugasan, tarikh akhir dan jadual terus pada peranti.',
    status: 'connected',
    category: 'device',
    permissionNote: 'Disambungkan ke sistem notifikasi dalaman & Web Notification API.',
  },
  {
    id: 'camera',
    name: 'Kamera AI',
    description: 'Analisis objek, pembacaan teks dan pemahaman persekitaran secara langsung.',
    status: 'connected',
    category: 'device',
    permissionNote: 'Sedia digunakan — kebenaran peranti diminta semasa membuka kamera.',
  },
  {
    id: 'screen_share',
    name: 'Perkongsian Skrin',
    description: 'Panduan langkah demi langkah berdasarkan paparan skrin yang dikongsi.',
    status: 'connected',
    category: 'device',
    permissionNote: 'Sedia digunakan melalui getDisplayMedia() apabila anda mulakan.',
  },
  {
    id: 'android_apps',
    name: 'Aplikasi & Intent Android',
    description: 'Pautan pantas membuka YouTube, Peta, Kamera, Alarm dan Tetapan telefon.',
    status: 'connected',
    category: 'android',
    permissionNote: 'Aktif melalui deep-link / Android Intent URI tanpa akses root.',
  },
  {
    id: 'google_calendar',
    name: 'Google Calendar',
    description: 'Kalendar dalaman & pautan pantas acara Google Calendar.',
    status: 'connected',
    category: 'google',
    permissionNote: 'Aktif melalui Kalendar dalaman dan pautan Google Calendar.',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Draf dan penghantaran e-mel dengan pengesahan pengguna wajib.',
    status: 'connected',
    category: 'google',
    permissionNote: 'Aktif melalui draf mailto dan pintasan Gmail Web.',
    requiresConfirmation: true,
  },
  {
    id: 'google_maps',
    name: 'Google Maps & Lokasi',
    description: 'Carian tempat berdekatan dan panduan arah.',
    status: 'connected',
    category: 'google',
    permissionNote: 'Aktif melalui pautan Google Maps & lokasi pelayar.',
  },
  {
    id: 'weather',
    name: 'Cuaca Semasa',
    description: 'Semakan cuaca masa nyata melalui carian web berlandaskan sumber.',
    status: 'connected',
    category: 'cloud',
    permissionNote: 'Aktif melalui carian web masa nyata pelayan.',
  },
  {
    id: 'cloud_storage',
    name: 'Storan Awan (Firebase)',
    description: 'Segerak memori, chat, tugasan, kalendar dan fail antara peranti.',
    status: 'connected',
    category: 'cloud',
    permissionNote: 'Pangkalan data Firebase tersedia; log masuk Google untuk segerak peranti.',
  },
];

export const INITIAL_CODE_PROJECTS: CodeProject[] = [
  {
    id: 'demo_html',
    name: 'Laman Kad Produktiviti',
    language: 'html',
    updatedAt: Date.now(),
    code: `<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: system-ui, sans-serif;
      background: #07070d;
      color: #f8fafc;
    }
    .card {
      padding: 2rem;
      border-radius: 1.25rem;
      border: 1px solid rgba(139,92,246,0.35);
      background: linear-gradient(145deg, #111322, #0b0d17);
      text-align: center;
      max-width: 340px;
    }
    button {
      margin-top: 1rem;
      padding: 0.7rem 1.4rem;
      border: 0;
      border-radius: 0.75rem;
      background: linear-gradient(135deg, #8b5cf6, #3b82f6);
      color: white;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h2>IMRAN TASK AI</h2>
    <p>Pratonton sandbox selamat yang sedia dijalankan.</p>
    <p id="kiraan">Klik: 0</p>
    <button onclick="tambah()">Tambah Fokus</button>
  </div>
  <script>
    let n = 0;
    function tambah() {
      n++;
      document.getElementById('kiraan').textContent = 'Klik: ' + n;
    }
  </script>
</body>
</html>`,
  },
  {
    id: 'demo_js',
    name: 'Pengira Purata Skor',
    language: 'javascript',
    updatedAt: Date.now(),
    code: `// Contoh fungsi JavaScript tulen
const skor = [88, 92, 79, 95, 84];
const jumlah = skor.reduce((a, b) => a + b, 0);
const purata = jumlah / skor.length;
console.log("Jumlah skor:", jumlah);
console.log("Purata skor:", purata.toFixed(2));`,
  },
  {
    id: 'demo_py',
    name: 'Pengurus Tugasan Python',
    language: 'python',
    updatedAt: Date.now(),
    code: `tugasan = [
    {"tajuk": "Siapkan pembentangan", "keutamaan": "Tinggi"},
    {"tajuk": "Semak kod Android", "keutamaan": "Sederhana"},
]

for idx, item in enumerate(tugasan, 1):
    print(f"{idx}. {item['tajuk']} [{item['keutamaan']}]")`,
  },
];

export const WELCOME_MEMORIES: MemoryItem[] = [
  {
    id: 'mem_welcome_1',
    category: 'preference',
    factType: 'fakta',
    title: 'Bahasa utama pengguna',
    content: 'Gunakan Bahasa Melayu secara lalai dengan gaya mesra, pintar dan mudah difahami.',
    source: 'Tetapan awal aplikasi',
    keywords: 'bahasa melayu komunikasi gaya',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
];

export const WELCOME_TASKS: TaskItem[] = [];
export const WELCOME_EVENTS: CalendarEvent[] = [];
export const WELCOME_ACTIVITIES: ActivityLog[] = [
  {
    id: 'act_boot',
    kind: 'system',
    title: 'Ekosistem IMRAN TASK AI dimulakan',
    detail: 'Ruang kerja sedia untuk chat, tugasan, memori, suara, kamera dan alatan.',
    status: 'berjaya',
    createdAt: Date.now(),
  },
];

export const MEMORY_CATEGORY_LABELS: Record<MemoryItem['category'], string> = {
  personal: 'Peribadi',
  task: 'Tugasan',
  event: 'Acara',
  idea: 'Idea',
  location: 'Lokasi',
  conversation: 'Perbualan',
  project: 'Projek',
  preference: 'Keutamaan',
};

export const FACT_TYPE_LABELS: Record<MemoryItem['factType'], string> = {
  fakta: 'Fakta Disimpan',
  andaian: 'Andaian',
  belum_diketahui: 'Belum Diketahui',
};

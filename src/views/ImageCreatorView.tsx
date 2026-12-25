import React, { useEffect, useRef, useState } from 'react';
import { Download, Trash2, Upload, Wand2, Eraser } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_ASSETS } from '../lib/defaults';

const STYLES = [
  'Realistic',
  'Anime Jepun',
  'Anime 3D',
  'Cartoon',
  'Manga',
  'Fantasy',
  'Cinematic',
  'Illustration',
  'Professional Design',
];

const RATIOS = [
  { id: '1:1', w: 640, h: 640 },
  { id: '4:3', w: 720, h: 540 },
  { id: '16:9', w: 800, h: 450 },
  { id: '3:4', w: 540, h: 720 },
  { id: '9:16', w: 450, h: 800 },
];

const PALETTES: Record<string, string[]> = {
  Realistic: ['#0b1220', '#1e3a8a', '#64748b', '#e2e8f0'],
  'Anime Jepun': ['#1e1b4b', '#ec4899', '#38bdf8', '#fde68a'],
  'Anime 3D': ['#0f172a', '#7c3aed', '#06b6d4', '#f472b6'],
  Cartoon: ['#1d4ed8', '#facc15', '#f97316', '#f8fafc'],
  Manga: ['#09090b', '#27272a', '#a1a1aa', '#fafafa'],
  Fantasy: ['#120a24', '#6d28d9', '#2563eb', '#f59e0b'],
  Cinematic: ['#05070d', '#1d4ed8', '#0ea5e9', '#fb923c'],
  Illustration: ['#18181b', '#8b5cf6', '#34d399', '#f43f5e'],
  'Professional Design': ['#07070d', '#312e81', '#3b82f6', '#c4b5fd'],
};

function hashText(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const ImageCreatorView: React.FC = () => {
  const { images, addImage, deleteImage, showToast } = useApp();
  const [prompt, setPrompt] = useState('Langit senja futuristik Kuala Lumpur dengan pantulan cahaya ungu dan biru');
  const [style, setStyle] = useState('Cinematic');
  const [ratioId, setRatioId] = useState('16:9');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(108);
  const [saturate, setSaturate] = useState(112);
  const [uploadedSrc, setUploadedSrc] = useState<string | null>(null);
  const [bgRemoved, setBgRemoved] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const activeRatio = RATIOS.find((r) => r.id === ratioId) || RATIOS[2];

  const renderArtwork = (saveToHistory = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = activeRatio.w;
    canvas.height = activeRatio.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = PALETTES[style] || PALETTES.Cinematic;
    const drawWithFilter = () => {
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;

      if (uploadedSrc) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          if (bgRemoved) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              if (lum < 34 || lum > 240) d[i + 3] = 0;
            }
            ctx.putImageData(imgData, 0, 0);
          }
          if (saveToHistory) {
            addImage({ prompt: prompt || 'Suntingan imej tempatan', style, aspectRatio: ratioId, resolution: `${canvas.width}×${canvas.height}`, dataUrl: canvas.toDataURL('image/png') });
            showToast('Imej berjaya disimpan ke sejarah tempatan.', 'success');
          }
        };
        img.src = uploadedSrc;
        return;
      }

      const rand = seededRandom(hashText(`${prompt}|${style}|${ratioId}`));
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Base gradient background
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, palette[0]);
      grad.addColorStop(0.55, palette[1]);
      grad.addColorStop(1, palette[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Procedural layered shapes matching style
      const layers = style === 'Manga' ? 14 : 9;
      for (let i = 0; i < layers; i++) {
        const cx = rand() * canvas.width;
        const cy = rand() * canvas.height;
        const rad = 60 + rand() * (canvas.width * 0.35);
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        g.addColorStop(0, `${palette[(i % (palette.length - 1)) + 1]}aa`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Horizon / geometric silhouette
      ctx.fillStyle = `${palette[0]}cc`;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height);
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const x = (s / steps) * canvas.width;
        const y = canvas.height * (0.62 + rand() * 0.16);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(canvas.width, canvas.height);
      ctx.closePath();
      ctx.fill();

      // Subtle architectural light lines
      ctx.strokeStyle = `${palette[3]}55`;
      ctx.lineWidth = style === 'Manga' ? 2 : 1.25;
      for (let l = 0; l < 6; l++) {
        ctx.beginPath();
        const y = canvas.height * (0.2 + rand() * 0.6);
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(
          canvas.width * 0.3,
          y + (rand() - 0.5) * 90,
          canvas.width * 0.7,
          y + (rand() - 0.5) * 90,
          canvas.width,
          y + (rand() - 0.5) * 40
        );
        ctx.stroke();
      }

      if (style === 'Professional Design' || style === 'Illustration') {
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '600 26px Outfit, sans-serif';
        ctx.fillText(prompt.slice(0, 38), 36, canvas.height - 52);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = '400 13px Plus Jakarta Sans, sans-serif';
        ctx.fillText(`IMRAN TASK AI · ${style}`, 36, canvas.height - 28);
      }

      if (bgRemoved) {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum < 34) d[i + 3] = 0;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      if (saveToHistory) {
        addImage({ prompt, style, aspectRatio: ratioId, resolution: `${canvas.width}×${canvas.height}`, dataUrl: canvas.toDataURL('image/png') });
        showToast('Karya visual dalaman disimpan.', 'success');
      }
    };

    drawWithFilter();
  };

  useEffect(() => {
    renderArtwork(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style, ratioId, brightness, contrast, saturate, uploadedSrc, bgRemoved]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `imran-visual-${Date.now()}.png`;
    a.click();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setUploadedSrc(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Pencipta & Penyunting Gambar</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Enjin visual prosedural dalaman — berjalan 100% secara tempatan pada peranti anda tanpa menghantar arahan kepada penyedia imej luar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="surface-panel rounded-2xl p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Penerangan Visual</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              className="w-full rounded-xl surface-elevated p-3 text-sm outline-none resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Gaya Visual</label>
            <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none">
              {STYLES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Nisbah Gambar</label>
            <div className="flex flex-wrap gap-1.5">
              {RATIOS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRatioId(r.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    ratioId === r.id ? 'accent-gradient text-white' : 'surface-elevated'
                  }`}
                >
                  {r.id}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
            <label className="text-xs text-[var(--text-secondary)] flex justify-between">
              <span>Kecerahan</span><span className="font-mono tabular-nums">{brightness}%</span>
            </label>
            <input type="range" min="50" max="150" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-violet-500" />
            <label className="text-xs text-[var(--text-secondary)] flex justify-between">
              <span>Kontras</span><span className="font-mono tabular-nums">{contrast}%</span>
            </label>
            <input type="range" min="60" max="160" value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-violet-500" />
            <label className="text-xs text-[var(--text-secondary)] flex justify-between">
              <span>Ketepuan</span><span className="font-mono tabular-nums">{saturate}%</span>
            </label>
            <input type="range" min="0" max="180" value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full accent-violet-500" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input ref={uploadRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            <button onClick={() => uploadRef.current?.click()} className="h-10 rounded-xl surface-elevated text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Muat Naik
            </button>
            <button onClick={() => setBgRemoved((b) => !b)} className={`h-10 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${bgRemoved ? 'accent-soft-bg accent-text' : 'surface-elevated'}`}>
              <Eraser className="w-3.5 h-3.5" /> Buang Latar
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => renderArtwork(true)} className="h-11 rounded-xl accent-gradient text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Wand2 className="w-4 h-4" /> Jana & Simpan
            </button>
            <button onClick={handleDownload} className="h-11 rounded-xl surface-elevated text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Download className="w-4 h-4" /> Eksport PNG
            </button>
          </div>
          {uploadedSrc && (
            <button onClick={() => setUploadedSrc(null)} className="w-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              Kembali ke Mod Penjanaan Prosedural
            </button>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="surface-panel rounded-2xl p-4 flex items-center justify-center min-h-[360px] bg-black/40 overflow-hidden">
            <canvas ref={canvasRef} className="max-w-full max-h-[460px] rounded-xl shadow-xl" />
          </div>

          <div className="surface-panel rounded-2xl p-4 space-y-3">
            <h2 className="font-display text-base font-semibold">Sejarah Visual & Sampel</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl overflow-hidden surface-elevated">
                <img src={BRAND_ASSETS.creativeSample} alt="Sampel kreatif" referrerPolicy="no-referrer" className="w-full h-24 object-cover" />
                <p className="p-2 text-[11px] truncate text-[var(--text-secondary)]">Sampel Studio</p>
              </div>
              {images.map((img) => (
                <div key={img.id} className="rounded-xl overflow-hidden surface-elevated relative group">
                  <img src={img.dataUrl} alt={img.prompt} referrerPolicy="no-referrer" className="w-full h-24 object-cover" />
                  <p className="p-2 text-[11px] truncate">{img.style}</p>
                  <button
                    onClick={() => deleteImage(img.id)}
                    className="absolute top-1.5 right-1.5 p-1 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

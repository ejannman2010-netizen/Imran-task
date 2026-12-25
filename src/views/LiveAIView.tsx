import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Camera,
  CameraOff,
  MonitorUp,
  MonitorOff,
  Volume2,
  VolumeX,
  Send,
  Loader2,
  ScanEye,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import { BRAND_ASSETS, VOICE_OPTIONS } from '../lib/defaults';

interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
}

export const LiveAIView: React.FC = () => {
  const { settings, updateSettings, addTask, addEvent, logActivity, updateConnectorStatus, showToast } = useApp();

  const [tab, setTab] = useState<'voice' | 'camera' | 'screen'>('voice');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [typedCmd, setTypedCmd] = useState('');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  // Camera & Screen streams
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [visionPrompt, setVisionPrompt] = useState('Terangkan apa yang kelihatan dengan jelas.');
  const [visionResult, setVisionResult] = useState('');

  const stopAllMedia = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStreamActive(false);
  };

  useEffect(() => {
    return () => {
      stopAllMedia();
      audioRef.current?.pause();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeaking = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const speakText = async (text: string) => {
    stopSpeaking();
    setSpeaking(true);
    try {
      const resp = await fetch(apiUrl('/api/ai/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 1200),
          voice: settings.voiceName,
          language: settings.language === 'ms' ? 'ms-MY' : 'en-US',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.audioBase64) throw new Error('fallback');
      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      audio.playbackRate = settings.voiceRate;
      audioRef.current = audio;
      audio.onended = () => setSpeaking(false);
      await audio.play();
    } catch {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = settings.language === 'ms' ? 'ms-MY' : 'en-US';
        u.rate = settings.voiceRate;
        u.pitch = settings.voicePitch;
        u.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(u);
      } else {
        setSpeaking(false);
      }
    }
  };

  const processVoiceTurn = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    stopSpeaking(); // Allow barge-in interrupt
    const nowTime = new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });
    setTranscript((prev) => [...prev, { id: `u_${Date.now()}`, role: 'user', text: clean, time: nowTime }]);
    setTypedCmd('');
    setBusy(true);

    try {
      const intentResp = await fetch(apiUrl('/api/ai/intent'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utterance: clean, language: settings.language }),
      });
      const data = await intentResp.json();
      if (!intentResp.ok) throw new Error(data.error || 'Ralat suara');

      let replyText = data.reply || 'Baik, saya faham.';
      if (data.intent === 'create_task' && data.target) {
        addTask({
          title: String(data.target),
          notes: `Melalui Live AI: ${clean}`,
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
          description: 'Melalui Live AI',
          date: String(data.date || new Date().toISOString().slice(0, 10)),
          startTime: String(data.time || '09:00'),
          endTime: '10:00',
          location: '',
          reminderMinutes: 15,
        });
      } else if (data.intent === 'chat') {
        const chatResp = await fetch(apiUrl('/api/ai/chat'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: clean }],
            reasoningMode: 'pantas',
            language: settings.language,
            personality: settings.personality,
          }),
        });
        const chatData = await chatResp.json();
        if (chatResp.ok && chatData.text) {
          replyText = chatData.text.replace(/```[\s\S]*?```/g, '').trim();
        }
      }

      setTranscript((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', text: replyText, time: new Date().toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }) },
      ]);
      logActivity('voice', 'Perbualan Live AI', clean.slice(0, 80), 'berjaya');
      await speakText(replyText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses suara';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Pengecaman suara tidak tersedia pada pelayar ini. Taip arahan di bawah.', 'warning');
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    stopSpeaking();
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
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript || '';
      if (text) processVoiceTurn(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const startCamera = async () => {
    stopAllMedia();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setStreamActive(true);
      updateConnectorStatus('camera', 'connected');
      logActivity('camera', 'Kamera AI diaktifkan', 'Menunggu tangkapan imej', 'berjaya');
    } catch {
      updateConnectorStatus('camera', 'permission_required');
      showToast('Akses kamera ditolak atau tidak tersedia.', 'error');
    }
  };

  const startScreenShare = async () => {
    stopAllMedia();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setStreamActive(true);
      updateConnectorStatus('screen_share', 'connected');
      stream.getVideoTracks()[0]?.addEventListener('ended', stopAllMedia);
      logActivity('camera', 'Perkongsian skrin dimulakan', 'Akses disahkan pengguna', 'berjaya');
    } catch {
      updateConnectorStatus('screen_share', 'permission_required');
      showToast('Perkongsian skrin dibatalkan atau tidak disokong.', 'warning');
    }
  };

  const analyzeSnapshot = async () => {
    if (!videoRef.current || !streamActive) {
      showToast('Sila aktifkan kamera atau perkongsian skrin terlebih dahulu.', 'warning');
      return;
    }
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1024, video.videoWidth || 640);
    canvas.height = Math.round(((video.videoHeight || 480) / (video.videoWidth || 640)) * canvas.width);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const base64 = dataUrl.split(',')[1];

    setBusy(true);
    setVisionResult('');
    try {
      const resp = await fetch(apiUrl('/api/ai/vision'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          prompt: visionPrompt,
          mode: tab === 'screen' ? 'screen' : 'camera',
          language: settings.language,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal menganalisis imej');
      setVisionResult(data.text || 'Tiada hasil analisis.');
      logActivity('camera', tab === 'screen' ? 'Analisis skrin selesai' : 'Analisis kamera selesai', visionPrompt.slice(0, 80), 'berjaya');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ralat analisis visual', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Live AI, Kamera & Skrin</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Perbualan suara dua hala, analisis kamera sebenar dan panduan perkongsian skrin atas kebenaran anda.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl surface-panel">
          {[
            { id: 'voice', label: 'Suara Live' },
            { id: 'camera', label: 'Kamera AI' },
            { id: 'screen', label: 'Kongsi Skrin' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                stopAllMedia();
                setTab(t.id as 'voice' | 'camera' | 'screen');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                tab === t.id ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'voice' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2 surface-panel rounded-2xl p-6 flex flex-col items-center justify-between gap-5 min-h-[420px]">
            <div className="flex flex-col items-center text-center gap-4 pt-4">
              <div className={`relative w-32 h-32 rounded-full p-1 transition-transform duration-300 ${speaking || listening ? 'scale-105 accent-gradient shadow-[0_0_50px_rgba(139,92,246,0.5)]' : 'surface-elevated'}`}>
                <img
                  src={BRAND_ASSETS.orbAvatar}
                  alt="IMRAN Voice Orb"
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover bg-[#07070d]"
                />
              </div>
              <div>
                <p className="font-display text-lg font-semibold">
                  {listening ? 'Mendengar suara anda...' : speaking ? 'IMRAN TASK AI sedang bercakap...' : busy ? 'Memproses arahan...' : 'Sedia untuk berbual'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Anda boleh mencelah bila-bila masa dengan menekan mikrofon atau butang Henti.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleMic}
                  className={`h-12 px-6 rounded-xl inline-flex items-center gap-2 text-sm font-medium cursor-pointer ${
                    listening ? 'bg-rose-500 text-white' : 'accent-gradient text-white'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {listening ? 'Henti Dengar' : 'Mula Bercakap'}
                </button>
                {speaking && (
                  <button
                    onClick={stopSpeaking}
                    className="h-12 px-4 rounded-xl surface-elevated inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <VolumeX className="w-4 h-4" />
                    Mencelah
                  </button>
                )}
              </div>
            </div>

            <div className="w-full space-y-3">
              <div className="max-h-48 overflow-y-auto space-y-2">
                {transcript.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl text-xs ${
                      item.role === 'user' ? 'accent-soft-bg text-[var(--text-primary)] ml-8' : 'surface-elevated mr-8'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-65 mr-2 tabular-nums">{item.time}</span>
                    {item.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  processVoiceTurn(typedCmd);
                }}
                className="flex gap-2"
              >
                <input
                  value={typedCmd}
                  onChange={(e) => setTypedCmd(e.target.value)}
                  placeholder='Contoh: "Ingatkan saya esok pukul 8 pagi"'
                  className="flex-1 h-11 rounded-xl surface-elevated px-3.5 text-sm outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !typedCmd.trim()}
                  className="min-w-[44px] h-11 rounded-xl accent-gradient text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>

          <div className="surface-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 accent-text" />
              <h2 className="font-display text-base font-semibold">Profil Suara AI</h2>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--text-secondary)]">Pilihan Suara</label>
              <select
                value={settings.voiceName}
                onChange={(e) => {
                  const found = VOICE_OPTIONS.find((v) => v.id === e.target.value);
                  updateSettings({
                    voiceName: e.target.value,
                    voiceGender: found?.gender || 'lelaki',
                  });
                }}
                className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>{v.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--text-secondary)] flex justify-between">
                <span>Kelajuan Suara</span>
                <span className="font-mono tabular-nums">{settings.voiceRate.toFixed(1)}x</span>
              </label>
              <input
                type="range"
                min="0.7"
                max="1.4"
                step="0.1"
                value={settings.voiceRate}
                onChange={(e) => updateSettings({ voiceRate: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--text-secondary)] flex justify-between">
                <span>Nada Suara (Fallback)</span>
                <span className="font-mono tabular-nums">{settings.voicePitch.toFixed(1)}</span>
              </label>
              <input
                type="range"
                min="0.7"
                max="1.3"
                step="0.1"
                value={settings.voicePitch}
                onChange={(e) => updateSettings({ voicePitch: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <button
              onClick={() => speakText('Hai! Saya ialah IMRAN TASK AI. Bagaimana saya boleh membantu anda hari ini?')}
              className="w-full py-2.5 rounded-xl surface-elevated text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              Uji Suara Sekarang
            </button>
          </div>
        </div>
      )}

      {(tab === 'camera' || tab === 'screen') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          <div className="surface-panel rounded-2xl p-4 space-y-3">
            <div className="aspect-video rounded-xl bg-black/80 overflow-hidden relative flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-contain ${streamActive ? 'block' : 'hidden'}`} />
              {!streamActive && (
                <div className="text-center p-6 space-y-2">
                  {tab === 'camera' ? <Camera className="w-8 h-8 mx-auto text-[var(--text-secondary)]" /> : <MonitorUp className="w-8 h-8 mx-auto text-[var(--text-secondary)]" />}
                  <p className="text-sm text-[var(--text-secondary)]">
                    {tab === 'camera' ? 'Kamera belum diaktifkan.' : 'Perkongsian skrin belum dimulakan.'}
                  </p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {!streamActive ? (
                <button
                  onClick={tab === 'camera' ? startCamera : startScreenShare}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl accent-gradient text-white text-sm font-medium cursor-pointer"
                >
                  {tab === 'camera' ? <Camera className="w-4 h-4" /> : <MonitorUp className="w-4 h-4" />}
                  {tab === 'camera' ? 'Mula Kamera' : 'Mula Kongsi Skrin'}
                </button>
              ) : (
                <>
                  <button
                    onClick={analyzeSnapshot}
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl accent-gradient text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanEye className="w-4 h-4" />}
                    Analisis Sekarang
                  </button>
                  <button
                    onClick={stopAllMedia}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl surface-elevated text-sm font-medium cursor-pointer"
                  >
                    {tab === 'camera' ? <CameraOff className="w-4 h-4" /> : <MonitorOff className="w-4 h-4" />}
                    Henti
                  </button>
                </>
              )}
            </div>
            <input
              value={visionPrompt}
              onChange={(e) => setVisionPrompt(e.target.value)}
              placeholder="Soalan tentang imej atau skrin..."
              className="w-full h-10 rounded-xl surface-elevated px-3 text-sm outline-none"
            />
          </div>

          <div className="surface-panel rounded-2xl p-5 flex flex-col gap-3">
            <h2 className="font-display text-base font-semibold">
              {tab === 'camera' ? 'Hasil Analisis Kamera AI' : 'Panduan Paparan Skrin'}
            </h2>
            {visionResult ? (
              <div className="text-sm leading-relaxed whitespace-pre-wrap overflow-y-auto flex-1">
                {visionResult}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                Aktifkan {tab === 'camera' ? 'kamera' : 'perkongsian skrin'}, kemudian tekan <strong>Analisis Sekarang</strong> untuk membaca teks, mengenal pasti objek atau mendapatkan panduan langkah demi langkah.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Send,
  Plus,
  Search,
  Trash2,
  Edit3,
  Copy,
  Share2,
  RotateCcw,
  Square,
  Paperclip,
  Mic,
  MicOff,
  Globe,
  ThumbsUp,
  ThumbsDown,
  Gamepad2,
  PanelLeftClose,
  PanelLeftOpen,
  Check,
  X,
  Volume2,
  ExternalLink,
} from 'lucide-react';
import { useApp, createId } from '../context/AppContext';
import { apiUrl } from '../lib/api';
import type { ChatAttachment, ChatMessage, ImranUISpec, ReasoningMode } from '../types';
import { InteractiveUIBlock } from '../components/InteractiveUIBlock';
import { ChatGames } from '../components/ChatGames';
import { BRAND_ASSETS } from '../lib/defaults';

function parseMessageContent(raw: string): { parts: Array<{ kind: 'md'; text: string } | { kind: 'ui'; spec: ImranUISpec }> } {
  const parts: Array<{ kind: 'md'; text: string } | { kind: 'ui'; spec: ImranUISpec }> = [];
  const regex = /```imran-ui\s*([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const before = raw.slice(lastIndex, match.index).trim();
      if (before) parts.push({ kind: 'md', text: before });
    }
    try {
      const parsed = JSON.parse(match[1].trim()) as ImranUISpec;
      if (parsed && parsed.type && parsed.title) {
        parts.push({ kind: 'ui', spec: parsed });
      }
    } catch {
      parts.push({ kind: 'md', text: match[0] });
    }
    lastIndex = match.index + match[0].length;
  }
  const rest = raw.slice(lastIndex).trim();
  if (rest) parts.push({ kind: 'md', text: rest });
  return { parts };
}

export const ChatView: React.FC = () => {
  const {
    settings,
    updateSettings,
    threads,
    messagesByThread,
    activeThreadId,
    setActiveThreadId,
    createThread,
    renameThread,
    deleteThread,
    appendMessage,
    updateMessage,
    deleteMessage,
    memories,
    tasks,
    logActivity,
    showToast,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState<string | null>(null);

  const [input, setInput] = useState('');
  const [useSearch, setUseSearch] = useState(false);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [recording, setRecording] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [longPressMsgId, setLongPressMsgId] = useState<string | null>(null);
  const [errorRetries, setErrorRetries] = useState<Record<string, string>>({});

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const startLongPress = (msgId: string) => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
    }
    longPressTimerRef.current = window.setTimeout(() => {
      setLongPressMsgId(msgId);
      if (navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {
          // ignore vibrate error
        }
      }
      longPressTimerRef.current = null;
    }, 2000);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const currentMessages = useMemo(
    () => (activeThreadId ? messagesByThread[activeThreadId] || [] : []),
    [activeThreadId, messagesByThread]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.preview.toLowerCase().includes(q) ||
        (messagesByThread[t.id] || []).some((m) => m.content.toLowerCase().includes(q))
    );
  }, [threads, searchQuery, messagesByThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, isGenerating]);

  const sendMessage = async (textOverride?: string, existingThreadId?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content && attachments.length === 0) return;

    const threadId = existingThreadId || activeThreadId || createThread();
    if (threadId !== activeThreadId) setActiveThreadId(threadId);

    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: content || `[Fail dilampirkan: ${attachments.map((a) => a.name).join(', ')}]`,
      attachmentName: attachments.map((a) => a.name).join(', ') || undefined,
      attachmentPreview: attachments.find((a) => a.isImage)
        ? `data:${attachments.find((a) => a.isImage)!.mimeType};base64,${attachments.find((a) => a.isImage)!.dataBase64}`
        : undefined,
      createdAt: Date.now(),
    };

    const currentHistory = messagesByThread[threadId] || [];
    appendMessage(threadId, userMsg);

    const pendingAttachments = [...attachments];
    if (!textOverride) setInput('');
    setAttachments([]);
    setIsGenerating(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const isFast = settings.reasoningMode === 'pantas';
    const aiMsgId = createId('msg');
    let streamedText = '';
    let addedPlaceholder = false;
    const startedAt = performance.now();

    try {
      const taskSummary = isFast
        ? undefined
        : tasks
            .filter((t) => !t.completed)
            .slice(0, 6)
            .map((t) => `- ${t.title} (${t.priority}${t.dueDate ? `, ${t.dueDate}` : ''})`)
            .join('\n');

      const resp = await fetch(apiUrl('/api/ai/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [
            ...currentHistory.slice(isFast ? -4 : -10).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: userMsg.content },
          ],
          reasoningMode: settings.reasoningMode,
          language: settings.language,
          personality: settings.personality,
          useSearch,
          stream: true,
          memories: isFast
            ? undefined
            : memories.slice(0, 10).map((m) => ({
                title: m.title,
                content: m.content,
                category: m.category,
                factType: m.factType,
              })),
          taskSummary,
          attachments: pendingAttachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            dataBase64: a.dataBase64,
          })),
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok && !contentType.includes('text/event-stream')) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || 'Ralat respons AI.');
      }

      if (contentType.includes('text/event-stream') && resp.body) {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let finalSources: ChatMessage['sources'] = [];

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              error?: string;
              sources?: ChatMessage['sources'];
            };
            if (evt.type === 'delta' && evt.text) {
              streamedText += evt.text;
              if (!addedPlaceholder) {
                addedPlaceholder = true;
                appendMessage(threadId, {
                  id: aiMsgId,
                  role: 'assistant',
                  content: streamedText,
                  reasoningMode: settings.reasoningMode,
                  feedback: 'none',
                  createdAt: Date.now(),
                });
              } else {
                updateMessage(threadId, aiMsgId, { content: streamedText });
              }
            } else if (evt.type === 'done') {
              finalSources = Array.isArray(evt.sources) ? evt.sources : [];
            } else if (evt.type === 'error') {
              throw new Error(evt.error || 'Ralat penstriman AI.');
            }
          }
        }

        if (addedPlaceholder && finalSources && finalSources.length > 0) {
          updateMessage(threadId, aiMsgId, { sources: finalSources });
        } else if (!addedPlaceholder) {
          appendMessage(threadId, {
            id: aiMsgId,
            role: 'assistant',
            content: streamedText || 'Tiada jawapan diterima.',
            reasoningMode: settings.reasoningMode,
            sources: finalSources,
            feedback: 'none',
            createdAt: Date.now(),
          });
        }
      } else {
        const data = await resp.json();
        appendMessage(threadId, {
          id: aiMsgId,
          role: 'assistant',
          content: data.text || 'Tiada jawapan diterima.',
          reasoningMode: settings.reasoningMode,
          sources: Array.isArray(data.sources) ? data.sources : [],
          feedback: 'none',
          createdAt: Date.now(),
        });
      }

      const elapsedSec = ((performance.now() - startedAt) / 1000).toFixed(1);
      logActivity(
        useSearch ? 'search' : 'chat',
        `Perbualan (${settings.reasoningMode} · ${elapsedSec}s)`,
        userMsg.content.slice(0, 100),
        'berjaya'
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        showToast('Penjanaan jawapan dihentikan.', 'info');
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal menghubungi pelayan AI.';
        const failId = addedPlaceholder ? aiMsgId : createId('msg');
        if (addedPlaceholder) {
          updateMessage(threadId, aiMsgId, { content: `${streamedText}\n\nRalat: ${msg}` });
        } else {
          appendMessage(threadId, {
            id: failId,
            role: 'assistant',
            content: `Maaf, terdapat ralat: ${msg}`,
            createdAt: Date.now(),
          });
        }
        setErrorRetries((prev) => ({ ...prev, [failId]: userMsg.content }));
        showToast(msg, 'error');
      }
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenerate = (msgIndex: number) => {
    if (!activeThreadId || isGenerating) return;
    const prevUser = [...currentMessages.slice(0, msgIndex)].reverse().find((m) => m.role === 'user');
    if (prevUser) sendMessage(prevUser.content, activeThreadId);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      showToast('Tidak dapat menyalin teks.', 'error');
    }
  };

  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'IMRAN TASK AI', text });
        return;
      } catch {
        // fallback copy
      }
    }
    await handleCopy('share', text);
    showToast('Teks disalin untuk dikongsi.', 'success');
  };

  const handleSpeak = async (text: string) => {
    const clean = text.replace(/```[\s\S]*?```/g, '').replace(/[#*_`]/g, '').slice(0, 800);
    if (!clean) return;
    try {
      const resp = await fetch(apiUrl('/api/ai/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          voice: settings.voiceName,
          language: settings.language === 'ms' ? 'ms-MY' : 'en-US',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.audioBase64) throw new Error(data.error || 'Gagal menjana audio.');
      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      audio.playbackRate = settings.voiceRate;
      await audio.play();
    } catch {
      if ('speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = settings.language === 'ms' ? 'ms-MY' : 'en-US';
        utter.rate = settings.voiceRate;
        utter.pitch = settings.voicePitch;
        window.speechSynthesis.speak(utter);
      } else {
        showToast('Suara tidak tersedia pada pelayar ini.', 'warning');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).slice(0, 3);
    for (const file of selected) {
      if (file.size > 6 * 1024 * 1024) {
        showToast(`Fail ${file.name} terlalu besar (maksimum 6MB).`, 'warning');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        setAttachments((prev) => [
          ...prev.slice(0, 2),
          {
            name: file.name,
            mimeType: file.type || 'text/plain',
            dataBase64: base64,
            isImage: file.type.startsWith('image/'),
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Pengecaman suara tidak disokong pelayar ini.', 'warning');
      return;
    }
    if (recording) {
      setRecording(false);
      return;
    }
    const rec = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    rec.lang = settings.language === 'ms' ? 'ms-MY' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const t = e.results[0]?.[0]?.transcript || '';
      setInput((prev) => (prev ? `${prev} ${t}` : t));
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    setRecording(true);
    rec.start();
  };

  const renderHistoryContent = () => (
    <>
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            createThread();
            setMobileSidebarOpen(false);
          }}
          className="flex-1 h-10 rounded-xl accent-gradient text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Chat Baharu
        </button>
        <button
          onClick={() => setMobileSidebarOpen(false)}
          className="md:hidden h-10 w-10 rounded-xl surface-elevated inline-flex items-center justify-center cursor-pointer"
          aria-label="Tutup sejarah"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari sejarah..."
          className="w-full h-9 rounded-xl surface-elevated pl-8 pr-3 text-xs outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1">
        {filteredThreads.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] px-2 py-6 text-center">
            Belum ada sejarah perbualan.
          </p>
        ) : (
          filteredThreads.map((t) => {
            const active = t.id === activeThreadId;
            const confirming = confirmDeleteThreadId === t.id;
            return (
              <div
                key={t.id}
                className={`group rounded-xl p-2.5 transition-colors ${
                  active ? 'accent-soft-bg' : 'hover:bg-white/5'
                }`}
              >
                {renamingId === t.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameThread(t.id, renameText);
                      setRenamingId(null);
                    }}
                    className="flex gap-1"
                  >
                    <input
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      autoFocus
                      className="flex-1 min-w-0 text-xs surface-elevated px-2 py-1 rounded outline-none"
                    />
                    <button type="submit" className="p-1 text-emerald-400 cursor-pointer" aria-label="Simpan nama">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : confirming ? (
                  <div className="space-y-1.5 text-xs">
                    <p className="text-[var(--text-primary)] font-medium">Padam perbualan ini?</p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          deleteThread(t.id);
                          setConfirmDeleteThreadId(null);
                          showToast('Perbualan dipadam.', 'info');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-medium cursor-pointer"
                      >
                        Ya, Padam
                      </button>
                      <button
                        onClick={() => setConfirmDeleteThreadId(null)}
                        className="px-2.5 py-1 rounded-lg surface-elevated text-[11px] cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => {
                        setActiveThreadId(t.id);
                        setMobileSidebarOpen(false);
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-medium truncate">{t.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5 tabular-nums">
                        {t.messageCount} mesej · {t.reasoningMode}
                      </p>
                    </button>
                    <div className="flex items-center gap-0.5 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        onClick={() => {
                          setRenamingId(t.id);
                          setRenameText(t.title);
                        }}
                        className="p-1 hover:text-[var(--text-primary)] text-[var(--text-secondary)] cursor-pointer"
                        aria-label="Namakan semula"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteThreadId(t.id)}
                        className="p-1 hover:text-rose-400 text-[var(--text-secondary)] cursor-pointer"
                        aria-label="Padam chat"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </>
  );

  return (
    <div className="imran-chat-height flex h-[calc(100dvh-116px)] lg:h-[calc(100dvh-88px)] gap-4 relative">
      {/* Desktop Chat History Sidebar */}
      {sidebarOpen && (
        <aside className="hidden md:flex w-64 shrink-0 flex-col surface-panel rounded-2xl p-3 gap-3">
          {renderHistoryContent()}
        </aside>
      )}

      {/* Mobile Chat History Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full surface-panel p-3 flex flex-col gap-3 shadow-2xl">
            {renderHistoryContent()}
          </aside>
        </div>
      )}

      {/* Main Chat Panel */}
      <div className="flex-1 min-w-0 flex flex-col surface-panel rounded-2xl overflow-hidden">
        {/* Chat Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Buka sejarah chat"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="hidden md:flex p-2 rounded-lg surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Tukar panel sejarah"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-1 p-1 rounded-xl surface-elevated">
              {(['pantas', 'biasa', 'mendalam'] as ReasoningMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => updateSettings({ reasoningMode: mode })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    settings.reasoningMode === mode
                      ? 'accent-gradient text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setUseSearch((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                useSearch ? 'accent-soft-bg accent-text' : 'surface-elevated text-[var(--text-secondary)]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Carian Web
            </button>
            <button
              onClick={() => setShowGames((g) => !g)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showGames ? 'accent-soft-bg accent-text' : 'surface-elevated text-[var(--text-secondary)]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Permainan
            </button>
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {showGames && <ChatGames onClose={() => setShowGames(false)} />}

          {currentMessages.length === 0 && !showGames && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 space-y-4">
              <img
                src={BRAND_ASSETS.orbAvatar}
                alt="IMRAN TASK AI"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-white/15"
              />
              <div>
                <h2 className="font-display text-xl font-semibold">Apa yang boleh saya bantu hari ini?</h2>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  Pilih mod kecerdasan Pantas, Biasa atau Mendalam. Saya juga boleh menjana kuiz, borang, carta dan permainan terus dalam ruang ini.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {[
                  'Buat kuiz 1 soalan pilihan A-D tentang teknologi AI.',
                  'Bantu saya rancang jadual belajar mingguan dengan senarai semak.',
                  'Cadangkan tugasan projek dan paparkan kad pengesahan tindakan.',
                  'Terangkan hukum fizik Newton dengan jadual perbandingan.',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-left p-3 rounded-xl surface-elevated text-xs hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {currentMessages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const parsed = isUser ? null : parseMessageContent(msg.content);
            const retryPrompt = errorRetries[msg.id];
            const showMenu = longPressMsgId === msg.id;

            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] sm:max-w-[78%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                  <div
                    onPointerDown={() => {
                      if (editingMsgId !== msg.id) startLongPress(msg.id);
                    }}
                    onPointerUp={cancelLongPress}
                    onPointerLeave={cancelLongPress}
                    onPointerCancel={cancelLongPress}
                    onContextMenu={(e) => {
                      if (longPressMsgId === msg.id) e.preventDefault();
                    }}
                    title="Tekan lama 2 saat untuk menu tindakan mesej"
                    className={`rounded-2xl px-4 py-3 text-sm relative ${
                      editingMsgId === msg.id ? '' : 'no-callout'
                    } ${
                      isUser
                        ? 'accent-gradient text-white'
                        : 'surface-elevated text-[var(--text-primary)] w-full'
                    } ${showMenu ? 'ring-2 ring-violet-400' : ''}`}
                  >
                    {msg.attachmentPreview && (
                      <img
                        src={msg.attachmentPreview}
                        alt={msg.attachmentName || 'Lampiran'}
                        referrerPolicy="no-referrer"
                        className="max-h-48 rounded-lg mb-2 object-cover"
                      />
                    )}
                    {msg.attachmentName && !msg.attachmentPreview && (
                      <p className="text-xs opacity-80 mb-1">Fail: {msg.attachmentName}</p>
                    )}

                    {editingMsgId === msg.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (activeThreadId) updateMessage(activeThreadId, msg.id, { content: editingText });
                          setEditingMsgId(null);
                        }}
                        className="space-y-2"
                      >
                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          rows={3}
                          className="w-full rounded-lg bg-black/25 p-2 text-sm outline-none"
                        />
                        <div className="flex gap-2 justify-end">
                          <button type="button" onClick={() => setEditingMsgId(null)} className="text-xs px-2.5 py-1 rounded bg-white/10 cursor-pointer">
                            Batal
                          </button>
                          <button type="submit" className="text-xs px-2.5 py-1 rounded bg-white text-slate-900 font-medium cursor-pointer">
                            Simpan
                          </button>
                        </div>
                      </form>
                    ) : isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <div className="imran-markdown">
                        {parsed?.parts.map((p, i) =>
                          p.kind === 'md' ? (
                            <ReactMarkdown key={i} remarkPlugins={[remarkGfm]}>
                              {p.text}
                            </ReactMarkdown>
                          ) : (
                            <InteractiveUIBlock key={i} spec={p.spec} onSendReply={(r) => sendMessage(r)} />
                          )
                        )}
                      </div>
                    )}

                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] space-y-1">
                        <p className="text-[11px] font-medium text-[var(--text-secondary)]">Sumber Rujukan:</p>
                        <div className="flex flex-wrap gap-2">
                          {msg.sources.map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] accent-text hover:underline"
                            >
                              {src.title || new URL(src.url).hostname}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2-second Long-Press Action Menu */}
                  {showMenu && (
                    <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 rounded-xl surface-panel border border-violet-500/40 shadow-lg text-xs">
                      <button
                        onClick={() => {
                          handleCopy(msg.id, msg.content);
                          setLongPressMsgId(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-elevated cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Salin
                      </button>
                      <button
                        onClick={() => {
                          handleShare(msg.content);
                          setLongPressMsgId(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-elevated cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" /> Kongsi
                      </button>
                      {isUser ? (
                        <>
                          <button
                            onClick={() => {
                              setEditingMsgId(msg.id);
                              setEditingText(msg.content);
                              setLongPressMsgId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg accent-gradient text-white cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() => {
                              if (activeThreadId) deleteMessage(activeThreadId, msg.id);
                              setLongPressMsgId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Padam
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => {
                              handleSpeak(msg.content);
                              setLongPressMsgId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-elevated cursor-pointer"
                          >
                            <Volume2 className="w-3 h-3" /> Baca
                          </button>
                          <button
                            onClick={() => {
                              handleRegenerate(idx);
                              setLongPressMsgId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-elevated cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Jana Semula
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setLongPressMsgId(null)}
                        className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Tutup menu"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Retry button when API request failed */}
                  {!isUser && retryPrompt && (
                    <button
                      onClick={() => {
                        setErrorRetries((prev) => {
                          const next = { ...prev };
                          delete next[msg.id];
                          return next;
                        });
                        if (activeThreadId) deleteMessage(activeThreadId, msg.id);
                        sendMessage(retryPrompt, activeThreadId || undefined);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-medium hover:bg-rose-500/25 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Cuba Semula
                    </button>
                  )}

                  {/* Message Action Controls */}
                  <div className="flex items-center gap-1 px-1 text-[var(--text-secondary)]">
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="p-1.5 rounded-lg hover:bg-white/5 hover:text-[var(--text-primary)] cursor-pointer"
                      title="Salin"
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => handleShare(msg.content)}
                      className="p-1.5 rounded-lg hover:bg-white/5 hover:text-[var(--text-primary)] cursor-pointer"
                      title="Kongsi"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    {isUser ? (
                      <>
                        <button
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingText(msg.content);
                          }}
                          className="p-1.5 rounded-lg hover:bg-white/5 hover:text-[var(--text-primary)] cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => activeThreadId && deleteMessage(activeThreadId, msg.id)}
                          className="p-1.5 rounded-lg hover:bg-white/5 hover:text-rose-400 cursor-pointer"
                          title="Padam"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleSpeak(msg.content)}
                          className="p-1.5 rounded-lg hover:bg-white/5 hover:text-[var(--text-primary)] cursor-pointer"
                          title="Baca dengan suara"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleRegenerate(idx)}
                          className="p-1.5 rounded-lg hover:bg-white/5 hover:text-[var(--text-primary)] cursor-pointer"
                          title="Jana semula"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => activeThreadId && updateMessage(activeThreadId, msg.id, { feedback: 'up' })}
                          className={`p-1.5 rounded-lg hover:bg-white/5 cursor-pointer ${msg.feedback === 'up' ? 'text-emerald-400' : ''}`}
                          title="Membantu"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => activeThreadId && updateMessage(activeThreadId, msg.id, { feedback: 'down' })}
                          className={`p-1.5 rounded-lg hover:bg-white/5 cursor-pointer ${msg.feedback === 'down' ? 'text-rose-400' : ''}`}
                          title="Perlu diperbaiki"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isGenerating && (
            <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)] px-1">
              <div className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:120ms]" />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:240ms]" />
              </div>
              <span>
                {useSearch
                  ? `Mencari maklumat masa nyata di web (${settings.reasoningMode})...`
                  : `IMRAN TASK AI sedang berfikir (${settings.reasoningMode})...`}
              </span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Attachment Preview Strip */}
        {attachments.length > 0 && (
          <div className="px-4 py-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
            {attachments.map((att, i) => (
              <div key={i} className="inline-flex items-center gap-2 surface-elevated rounded-lg px-2.5 py-1.5 text-xs">
                <span className="truncate max-w-[160px]">{att.name}</span>
                <button
                  onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 sm:p-4 border-t border-[var(--border-subtle)] flex items-end gap-2"
        >
          <input ref={fileInputRef} type="file" multiple accept="image/*,.pdf,.txt,.md,.csv,.json,.js,.py,.html" className="hidden" onChange={handleFileChange} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-w-[44px] h-11 rounded-xl surface-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            title="Muat naik gambar atau dokumen"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`min-w-[44px] h-11 rounded-xl flex items-center justify-center cursor-pointer shrink-0 ${
              recording ? 'bg-rose-500 text-white' : 'surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Rakaman suara"
          >
            {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={1}
            placeholder="Tulis mesej kepada IMRAN TASK AI..."
            className="flex-1 min-w-0 max-h-32 min-h-[44px] rounded-xl surface-elevated px-3.5 py-2.5 text-sm outline-none resize-none focus:border-[var(--accent-primary)]"
          />
          {isGenerating ? (
            <button
              type="button"
              onClick={handleStop}
              className="min-w-[44px] h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center cursor-pointer shrink-0"
              title="Hentikan jawapan"
            >
              <Square className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() && attachments.length === 0}
              className="min-w-[44px] h-11 rounded-xl accent-gradient text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
              title="Hantar"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

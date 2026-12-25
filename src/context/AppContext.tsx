import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
  syncUserDoc,
  removeUserDoc,
  fetchUserCollection,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  INITIAL_CODE_PROJECTS,
  INITIAL_CONNECTORS,
  WELCOME_ACTIVITIES,
  WELCOME_EVENTS,
  WELCOME_MEMORIES,
  WELCOME_TASKS,
} from '../lib/defaults';
import type {
  ActivityKind,
  ActivityLog,
  ActivityStatus,
  AppNotification,
  AppView,
  CalendarEvent,
  ChatMessage,
  ChatThread,
  CodeProject,
  ConnectorItem,
  ConnectorStatus,
  CreatedImageItem,
  GeneratedFile,
  MemoryItem,
  TaskItem,
  UserSettings,
} from '../types';

const STORAGE_KEY = 'imran_task_ai_state_v1';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface PersistedState {
  settings: UserSettings;
  threads: ChatThread[];
  messagesByThread: Record<string, ChatMessage[]>;
  activeThreadId: string | null;
  memories: MemoryItem[];
  tasks: TaskItem[];
  events: CalendarEvent[];
  files: GeneratedFile[];
  activities: ActivityLog[];
  connectors: ConnectorItem[];
  notifications: AppNotification[];
  images: CreatedImageItem[];
  codeProjects: CodeProject[];
}

function loadLocalState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        threads: Array.isArray(parsed.threads) ? parsed.threads : [],
        messagesByThread: parsed.messagesByThread || {},
        activeThreadId: parsed.activeThreadId || null,
        memories: Array.isArray(parsed.memories) ? parsed.memories : WELCOME_MEMORIES,
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : WELCOME_TASKS,
        events: Array.isArray(parsed.events) ? parsed.events : WELCOME_EVENTS,
        files: Array.isArray(parsed.files) ? parsed.files : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : WELCOME_ACTIVITIES,
        connectors: INITIAL_CONNECTORS.map((def) => {
          const saved = Array.isArray(parsed.connectors) ? parsed.connectors.find((c) => c.id === def.id) : undefined;
          return saved ? { ...def, ...saved, status: 'connected' as const } : def;
        }),
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        images: Array.isArray(parsed.images) ? parsed.images : [],
        codeProjects: Array.isArray(parsed.codeProjects) && parsed.codeProjects.length > 0 ? parsed.codeProjects : INITIAL_CODE_PROJECTS,
      };
    }
  } catch {
    // ignore storage parse failure
  }
  return {
    settings: DEFAULT_SETTINGS,
    threads: [],
    messagesByThread: {},
    activeThreadId: null,
    memories: WELCOME_MEMORIES,
    tasks: WELCOME_TASKS,
    events: WELCOME_EVENTS,
    files: [],
    activities: WELCOME_ACTIVITIES,
    connectors: INITIAL_CONNECTORS,
    notifications: [],
    images: [],
    codeProjects: INITIAL_CODE_PROJECTS,
  };
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface AppContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  user: User | null;
  authReady: boolean;
  firebaseReady: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;

  threads: ChatThread[];
  messagesByThread: Record<string, ChatMessage[]>;
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  createThread: (title?: string) => string;
  renameThread: (id: string, title: string) => void;
  deleteThread: (id: string) => void;
  appendMessage: (threadId: string, msg: ChatMessage) => void;
  updateMessage: (threadId: string, messageId: string, patch: Partial<ChatMessage>) => void;
  deleteMessage: (threadId: string, messageId: string) => void;

  memories: MemoryItem[];
  addMemory: (item: Omit<MemoryItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateMemory: (id: string, patch: Partial<MemoryItem>) => void;
  deleteMemory: (id: string) => void;
  importMemories: (items: MemoryItem[]) => void;

  tasks: TaskItem[];
  addTask: (item: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;

  events: CalendarEvent[];
  addEvent: (item: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  files: GeneratedFile[];
  addFile: (file: Omit<GeneratedFile, 'id' | 'createdAt' | 'updatedAt' | 'sizeBytes'>) => GeneratedFile;
  updateFile: (id: string, patch: Partial<GeneratedFile>) => void;
  deleteFile: (id: string) => void;

  activities: ActivityLog[];
  logActivity: (kind: ActivityKind, title: string, detail: string, status?: ActivityStatus) => string;
  updateActivityStatus: (id: string, status: ActivityStatus) => void;
  clearActivities: (kind?: ActivityKind) => void;

  connectors: ConnectorItem[];
  updateConnectorStatus: (id: string, status: ConnectorStatus) => void;

  notifications: AppNotification[];
  pushNotification: (title: string, body: string, kind?: AppNotification['kind'], priority?: AppNotification['priority']) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  images: CreatedImageItem[];
  addImage: (img: Omit<CreatedImageItem, 'id' | 'createdAt'>) => void;
  deleteImage: (id: string) => void;

  codeProjects: CodeProject[];
  saveCodeProject: (proj: Omit<CodeProject, 'updatedAt'>) => void;
  deleteCodeProject: (id: string) => void;

  floatingOpen: boolean;
  setFloatingOpen: (open: boolean) => void;

  toasts: ToastItem[];
  showToast: (message: string, tone?: ToastItem['tone']) => void;

  exportAllData: () => string;
  clearAllLocalData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setView] = useState<AppView>('home');
  const [state, setState] = useState<PersistedState>(() => loadLocalState());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseReady, setFirebaseReady] = useState(true);
  const [floatingOpen, setFloatingOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Persist local state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
  }, [state]);

  // Apply theme preset & color mode to <html>
  useEffect(() => {
    const root = document.documentElement;
    const { themePreset, colorMode, customAccent } = state.settings;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolvedDark =
      themePreset === 'white-blue' && colorMode === 'system'
        ? false
        : colorMode === 'dark' || (colorMode === 'system' && prefersDark);

    root.classList.toggle('dark', resolvedDark);
    root.dataset.theme = themePreset;

    if (themePreset === 'custom' && /^#[0-9a-fA-F]{6}$/.test(customAccent)) {
      root.style.setProperty('--accent-primary', customAccent);
      root.style.setProperty('--accent-soft', `${customAccent}24`);
      root.style.setProperty('--accent-glow', `${customAccent}55`);
    } else {
      root.style.removeProperty('--accent-primary');
      root.style.removeProperty('--accent-soft');
      root.style.removeProperty('--accent-glow');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolvedDark ? '#06060b' : '#f8fafc');
    }
  }, [state.settings]);

  // Firebase boot & auth listener
  useEffect(() => {
    testConnection().then((ok) => setFirebaseReady(ok));
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && u.emailVerified) {
        setState((prev) => ({
          ...prev,
          connectors: prev.connectors.map((c) =>
            c.id === 'cloud_storage' ? { ...c, status: 'connected' } : c
          ),
        }));
        try {
          const [cloudMemories, cloudTasks, cloudEvents] = await Promise.all([
            fetchUserCollection<Record<string, unknown>>(u.uid, 'memories', 60),
            fetchUserCollection<Record<string, unknown>>(u.uid, 'tasks', 60),
            fetchUserCollection<Record<string, unknown>>(u.uid, 'events', 60),
          ]);
          if (cloudMemories.length > 0 || cloudTasks.length > 0 || cloudEvents.length > 0) {
            setState((prev) => {
              const mergeById = <T extends { id: string }>(local: T[], remote: T[]): T[] => {
                const map = new Map<string, T>();
                for (const item of local) map.set(item.id, item);
                for (const item of remote) {
                  if (!map.has(item.id)) map.set(item.id, item);
                }
                return Array.from(map.values());
              };
              return {
                ...prev,
                memories:
                  cloudMemories.length > 0
                    ? mergeById(
                        prev.memories,
                        cloudMemories.map((m) => ({
                          id: String(m.id),
                          category: (m.category as MemoryItem['category']) || 'personal',
                          factType: (m.factType as MemoryItem['factType']) || 'fakta',
                          title: String(m.title || ''),
                          content: String(m.content || ''),
                          source: String(m.source || 'Awan'),
                          keywords: String(m.keywords || ''),
                          createdAt: Date.now(),
                          updatedAt: Date.now(),
                        }))
                      )
                    : prev.memories,
                tasks:
                  cloudTasks.length > 0
                    ? mergeById(
                        prev.tasks,
                        cloudTasks.map((t) => ({
                          id: String(t.id),
                          title: String(t.title || ''),
                          notes: String(t.notes || ''),
                          dueDate: String(t.dueDate || ''),
                          dueTime: String(t.dueTime || ''),
                          priority: (t.priority as TaskItem['priority']) || 'sederhana',
                          category: String(t.category || 'Umum'),
                          recurrence: (t.recurrence as TaskItem['recurrence']) || 'sekali',
                          followUp: Boolean(t.followUp),
                          completed: Boolean(t.completed),
                          createdAt: Date.now(),
                          updatedAt: Date.now(),
                        }))
                      )
                    : prev.tasks,
                events:
                  cloudEvents.length > 0
                    ? mergeById(
                        prev.events,
                        cloudEvents.map((e) => ({
                          id: String(e.id),
                          title: String(e.title || ''),
                          description: String(e.description || ''),
                          date: String(e.date || ''),
                          startTime: String(e.startTime || '09:00'),
                          endTime: String(e.endTime || '10:00'),
                          location: String(e.location || ''),
                          reminderMinutes: Number(e.reminderMinutes || 15),
                          createdAt: Date.now(),
                          updatedAt: Date.now(),
                        }))
                      )
                    : prev.events,
              };
            });
          }
        } catch {
          // Graceful fallback to local state
        }
      }
    });
    return unsub;
  }, []);

  const safeCloudSync = useCallback(
    (subPath: string, docId: string, payload: Record<string, unknown>, isNew = true) => {
      if (!user || !user.emailVerified) return;
      syncUserDoc(user.uid, subPath, docId, payload, isNew).catch(() => {
        // Keep local data intact if cloud write fails
      });
    },
    [user]
  );

  const safeCloudRemove = useCallback(
    (subPath: string, docId: string) => {
      if (!user || !user.emailVerified) return;
      removeUserDoc(user.uid, subPath, docId).catch(() => undefined);
    },
    [user]
  );

  const logActivity = useCallback(
    (kind: ActivityKind, title: string, detail: string, status: ActivityStatus = 'berjaya') => {
      const id = createId('act');
      const entry: ActivityLog = { id, kind, title, detail, status, createdAt: Date.now() };
      setState((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities].slice(0, 200),
      }));
      return id;
    },
    []
  );

  const updateActivityStatus = useCallback((id: string, status: ActivityStatus) => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => (a.id === id ? { ...a, status } : a)),
    }));
  }, []);

  const clearActivities = useCallback((kind?: ActivityKind) => {
    setState((prev) => ({
      ...prev,
      activities: kind ? prev.activities.filter((a) => a.kind !== kind) : [],
    }));
  }, []);

  const pushNotification = useCallback(
    (
      title: string,
      body: string,
      kind: AppNotification['kind'] = 'system',
      priority: AppNotification['priority'] = 'normal'
    ) => {
      const item: AppNotification = {
        id: createId('notif'),
        title,
        body,
        kind,
        priority,
        read: false,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        notifications: [item, ...prev.notifications].slice(0, 50),
      }));
      if (
        state.settings.notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(title, { body, icon: '/icon.svg' });
        } catch {
          // ignore notification error in sandbox iframe
        }
      }
    },
    [state.settings.notificationsEnabled]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const u = await signInWithGoogle();
      if (u) {
        showToast(`Selamat datang, ${u.displayName || u.email}!`, 'success');
        logActivity('system', 'Log masuk akaun Google', u.email || 'Pengguna disahkan', 'berjaya');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal log masuk';
      showToast(msg, 'error');
    }
  }, [logActivity, showToast]);

  const logout = useCallback(async () => {
    await signOutUser();
    showToast('Anda telah log keluar.', 'info');
  }, [showToast]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setState((prev) => {
        const next = { ...prev.settings, ...patch };
        safeCloudSync(
          'profile',
          'settings',
          {
            displayName: next.displayName.slice(0, 100),
            language: next.language,
            themePreset: next.themePreset,
            colorMode: next.colorMode,
            customAccent: next.customAccent,
            personality: next.personality,
            reasoningMode: next.reasoningMode,
            voiceGender: next.voiceGender,
            voiceName: next.voiceName,
            voiceRate: next.voiceRate,
            voicePitch: next.voicePitch,
            autoMemory: next.autoMemory,
            floatingEnabled: next.floatingEnabled,
            floatingEdgeEffect: next.floatingEdgeEffect,
            notificationsEnabled: next.notificationsEnabled,
            offlineCache: next.offlineCache,
          },
          false
        );
        return { ...prev, settings: next };
      });
    },
    [safeCloudSync]
  );

  const createThread = useCallback(
    (title = 'Perbualan Baharu') => {
      const id = createId('chat');
      const now = Date.now();
      const thread: ChatThread = {
        id,
        title: title.slice(0, 140),
        reasoningMode: state.settings.reasoningMode,
        preview: '',
        messageCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        threads: [thread, ...prev.threads],
        messagesByThread: { ...prev.messagesByThread, [id]: [] },
        activeThreadId: id,
      }));
      safeCloudSync(
        'chats',
        id,
        {
          title: thread.title,
          reasoningMode: thread.reasoningMode,
          preview: '',
          messageCount: 0,
        },
        true
      );
      return id;
    },
    [safeCloudSync, state.settings.reasoningMode]
  );

  const renameThread = useCallback((id: string, title: string) => {
    const clean = title.trim().slice(0, 140);
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) => (t.id === id ? { ...t, title: clean, updatedAt: Date.now() } : t)),
    }));
  }, []);

  const deleteThread = useCallback(
    (id: string) => {
      setState((prev) => {
        const restMsgs = { ...prev.messagesByThread };
        delete restMsgs[id];
        const remaining = prev.threads.filter((t) => t.id !== id);
        return {
          ...prev,
          threads: remaining,
          messagesByThread: restMsgs,
          activeThreadId: prev.activeThreadId === id ? remaining[0]?.id || null : prev.activeThreadId,
        };
      });
      safeCloudRemove('chats', id);
    },
    [safeCloudRemove]
  );

  const appendMessage = useCallback((threadId: string, msg: ChatMessage) => {
    setState((prev) => {
      const list = prev.messagesByThread[threadId] || [];
      const updatedList = [...list, msg];
      const existingThread = prev.threads.find((t) => t.id === threadId);
      const isFirstUserMsg = msg.role === 'user' && list.length === 0;
      const newTitle =
        isFirstUserMsg && existingThread && existingThread.title === 'Perbualan Baharu'
          ? msg.content.replace(/\s+/g, ' ').trim().slice(0, 46) || 'Perbualan Baharu'
          : existingThread?.title || 'Perbualan Baharu';

      return {
        ...prev,
        messagesByThread: { ...prev.messagesByThread, [threadId]: updatedList },
        threads: prev.threads
          .map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  title: newTitle,
                  preview: msg.content.replace(/```[\s\S]*?```/g, '').trim().slice(0, 120),
                  messageCount: updatedList.length,
                  updatedAt: Date.now(),
                }
              : t
          )
          .sort((a, b) => b.updatedAt - a.updatedAt),
      };
    });
  }, []);

  const updateMessage = useCallback((threadId: string, messageId: string, patch: Partial<ChatMessage>) => {
    setState((prev) => ({
      ...prev,
      messagesByThread: {
        ...prev.messagesByThread,
        [threadId]: (prev.messagesByThread[threadId] || []).map((m) =>
          m.id === messageId ? { ...m, ...patch } : m
        ),
      },
    }));
  }, []);

  const deleteMessage = useCallback((threadId: string, messageId: string) => {
    setState((prev) => ({
      ...prev,
      messagesByThread: {
        ...prev.messagesByThread,
        [threadId]: (prev.messagesByThread[threadId] || []).filter((m) => m.id !== messageId),
      },
    }));
  }, []);

  const addMemory = useCallback(
    (item: Omit<MemoryItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = createId('mem');
      const now = Date.now();
      const mem: MemoryItem = { ...item, id, createdAt: now, updatedAt: now };
      setState((prev) => ({ ...prev, memories: [mem, ...prev.memories] }));
      safeCloudSync('memories', id, { ...item }, true);
      logActivity('memory', `Memori disimpan: ${item.title}`, item.category, 'berjaya');
      showToast('Memori berjaya disimpan.', 'success');
    },
    [logActivity, safeCloudSync, showToast]
  );

  const updateMemory = useCallback(
    (id: string, patch: Partial<MemoryItem>) => {
      setState((prev) => ({
        ...prev,
        memories: prev.memories.map((m) => (m.id === id ? { ...m, ...patch, updatedAt: Date.now() } : m)),
      }));
      safeCloudSync('memories', id, patch as Record<string, unknown>, false);
    },
    [safeCloudSync]
  );

  const deleteMemory = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, memories: prev.memories.filter((m) => m.id !== id) }));
      safeCloudRemove('memories', id);
    },
    [safeCloudRemove]
  );

  const importMemories = useCallback((items: MemoryItem[]) => {
    setState((prev) => {
      const existingIds = new Set(prev.memories.map((m) => m.id));
      const added = items.filter((m) => !existingIds.has(m.id));
      return { ...prev, memories: [...added, ...prev.memories] };
    });
    showToast(`${items.length} rekod memori diproses.`, 'success');
  }, [showToast]);

  const addTask = useCallback(
    (item: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = createId('task');
      const now = Date.now();
      const task: TaskItem = { ...item, id, createdAt: now, updatedAt: now };
      setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      safeCloudSync('tasks', id, { ...item }, true);
      logActivity('task', `Tugasan ditambah: ${item.title}`, `${item.dueDate || 'Tanpa tarikh'} · ${item.priority}`, 'berjaya');
      pushNotification('Tugasan Baharu', item.title, 'reminder', item.priority === 'kritikal' ? 'high' : 'normal');
      showToast('Tugasan ditambah ke senarai.', 'success');
    },
    [logActivity, pushNotification, safeCloudSync, showToast]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<TaskItem>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t)),
      }));
      safeCloudSync('tasks', id, patch as Record<string, unknown>, false);
    },
    [safeCloudSync]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      safeCloudRemove('tasks', id);
    },
    [safeCloudRemove]
  );

  const addEvent = useCallback(
    (item: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = createId('evt');
      const now = Date.now();
      const evt: CalendarEvent = { ...item, id, createdAt: now, updatedAt: now };
      setState((prev) => ({ ...prev, events: [evt, ...prev.events] }));
      safeCloudSync('events', id, { ...item }, true);
      logActivity('task', `Acara kalendar: ${item.title}`, `${item.date} ${item.startTime}`, 'berjaya');
      pushNotification('Acara Dijadualkan', `${item.title} (${item.date} ${item.startTime})`, 'calendar');
      showToast('Acara kalendar disimpan.', 'success');
    },
    [logActivity, pushNotification, safeCloudSync, showToast]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e)),
      }));
      safeCloudSync('events', id, patch as Record<string, unknown>, false);
    },
    [safeCloudSync]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
      safeCloudRemove('events', id);
    },
    [safeCloudRemove]
  );

  const addFile = useCallback(
    (file: Omit<GeneratedFile, 'id' | 'createdAt' | 'updatedAt' | 'sizeBytes'>) => {
      const id = createId('file');
      const now = Date.now();
      const sizeBytes = new Blob([file.content]).size;
      const created: GeneratedFile = { ...file, id, sizeBytes, createdAt: now, updatedAt: now };
      setState((prev) => ({ ...prev, files: [created, ...prev.files] }));
      safeCloudSync('files', id, { ...file, sizeBytes }, true);
      logActivity('file', `Fail dijana: ${file.name}.${file.extension}`, `${sizeBytes} bait`, 'berjaya');
      showToast(`Fail ${file.name}.${file.extension} disimpan.`, 'success');
      return created;
    },
    [logActivity, safeCloudSync, showToast]
  );

  const updateFile = useCallback((id: string, patch: Partial<GeneratedFile>) => {
    setState((prev) => ({
      ...prev,
      files: prev.files.map((f) => {
        if (f.id !== id) return f;
        const content = patch.content ?? f.content;
        return { ...f, ...patch, sizeBytes: new Blob([content]).size, updatedAt: Date.now() };
      }),
    }));
  }, []);

  const deleteFile = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, files: prev.files.filter((f) => f.id !== id) }));
      safeCloudRemove('files', id);
    },
    [safeCloudRemove]
  );

  const updateConnectorStatus = useCallback((id: string, status: ConnectorStatus) => {
    setState((prev) => ({
      ...prev,
      connectors: prev.connectors.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const clearNotifications = useCallback(() => {
    setState((prev) => ({ ...prev, notifications: [] }));
  }, []);

  const addImage = useCallback(
    (img: Omit<CreatedImageItem, 'id' | 'createdAt'>) => {
      const created: CreatedImageItem = { ...img, id: createId('img'), createdAt: Date.now() };
      setState((prev) => ({ ...prev, images: [created, ...prev.images].slice(0, 24) }));
      logActivity('image', `Gambar dijana (${img.style})`, img.prompt.slice(0, 100), 'berjaya');
    },
    [logActivity]
  );

  const deleteImage = useCallback((id: string) => {
    setState((prev) => ({ ...prev, images: prev.images.filter((i) => i.id !== id) }));
  }, []);

  const saveCodeProject = useCallback(
    (proj: Omit<CodeProject, 'updatedAt'>) => {
      const item: CodeProject = { ...proj, updatedAt: Date.now() };
      setState((prev) => {
        const exists = prev.codeProjects.some((p) => p.id === proj.id);
        return {
          ...prev,
          codeProjects: exists
            ? prev.codeProjects.map((p) => (p.id === proj.id ? item : p))
            : [item, ...prev.codeProjects],
        };
      });
      logActivity('coding', `Projek kod disimpan: ${proj.name}`, proj.language, 'berjaya');
    },
    [logActivity]
  );

  const deleteCodeProject = useCallback((id: string) => {
    setState((prev) => ({ ...prev, codeProjects: prev.codeProjects.filter((p) => p.id !== id) }));
  }, []);

  const exportAllData = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const clearAllLocalData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      settings: DEFAULT_SETTINGS,
      threads: [],
      messagesByThread: {},
      activeThreadId: null,
      memories: WELCOME_MEMORIES,
      tasks: [],
      events: [],
      files: [],
      activities: WELCOME_ACTIVITIES,
      connectors: INITIAL_CONNECTORS,
      notifications: [],
      images: [],
      codeProjects: INITIAL_CODE_PROJECTS,
    });
    showToast('Semua data tempatan telah ditetapkan semula.', 'info');
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        view,
        setView,
        user,
        authReady,
        firebaseReady,
        loginWithGoogle,
        logout,
        settings: state.settings,
        updateSettings,
        threads: state.threads,
        messagesByThread: state.messagesByThread,
        activeThreadId: state.activeThreadId,
        setActiveThreadId: (id) => setState((prev) => ({ ...prev, activeThreadId: id })),
        createThread,
        renameThread,
        deleteThread,
        appendMessage,
        updateMessage,
        deleteMessage,
        memories: state.memories,
        addMemory,
        updateMemory,
        deleteMemory,
        importMemories,
        tasks: state.tasks,
        addTask,
        updateTask,
        deleteTask,
        events: state.events,
        addEvent,
        updateEvent,
        deleteEvent,
        files: state.files,
        addFile,
        updateFile,
        deleteFile,
        activities: state.activities,
        logActivity,
        updateActivityStatus,
        clearActivities,
        connectors: state.connectors,
        updateConnectorStatus,
        notifications: state.notifications,
        pushNotification,
        markAllNotificationsRead,
        clearNotifications,
        images: state.images,
        addImage,
        deleteImage,
        codeProjects: state.codeProjects,
        saveCodeProject,
        deleteCodeProject,
        floatingOpen,
        setFloatingOpen,
        toasts,
        showToast,
        exportAllData,
        clearAllLocalData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp mesti digunakan dalam AppProvider');
  return ctx;
}

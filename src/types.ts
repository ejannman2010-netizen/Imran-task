export type AppView =
  | 'home'
  | 'chat'
  | 'live'
  | 'memory'
  | 'tasks'
  | 'calendar'
  | 'tools'
  | 'images'
  | 'coding'
  | 'files'
  | 'activity'
  | 'settings';

export type LanguageCode = 'ms' | 'en' | 'ar' | 'ja' | 'zh';
export type ThemePreset = 'black-purple' | 'black-blue' | 'white-blue' | 'custom';
export type ColorMode = 'dark' | 'light' | 'system';
export type ReasoningMode = 'pantas' | 'biasa' | 'mendalam';
export type AIPersonality = 'mesra' | 'bijak' | 'serius' | 'teruja' | 'tegas' | 'adaptif';
export type VoiceGender = 'lelaki' | 'perempuan';
export type EdgeEffect = 'purple' | 'blue' | 'cyan' | 'pink' | 'rainbow';

export type MemoryCategory =
  | 'personal'
  | 'task'
  | 'event'
  | 'idea'
  | 'location'
  | 'conversation'
  | 'project'
  | 'preference';

export type MemoryFactType = 'fakta' | 'andaian' | 'belum_diketahui';

export type TaskPriority = 'rendah' | 'sederhana' | 'tinggi' | 'kritikal';
export type TaskRecurrence = 'sekali' | 'harian' | 'mingguan' | 'bulanan';

export type ActivityKind =
  | 'chat'
  | 'voice'
  | 'image'
  | 'file'
  | 'coding'
  | 'task'
  | 'connector'
  | 'search'
  | 'camera'
  | 'memory'
  | 'system';

export type ActivityStatus = 'berjaya' | 'menunggu' | 'dibatalkan' | 'ralat';

export type ConnectorStatus = 'connected' | 'disconnected' | 'permission_required' | 'error';

export interface UserSettings {
  displayName: string;
  language: LanguageCode;
  themePreset: ThemePreset;
  colorMode: ColorMode;
  customAccent: string;
  personality: AIPersonality;
  reasoningMode: ReasoningMode;
  voiceGender: VoiceGender;
  voiceName: string;
  voiceRate: number;
  voicePitch: number;
  autoMemory: boolean;
  floatingEnabled: boolean;
  floatingEdgeEffect: EdgeEffect;
  notificationsEnabled: boolean;
  offlineCache: boolean;
}

export interface SearchSource {
  url: string;
  title?: string;
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  dataBase64: string;
  isImage: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reasoningMode?: ReasoningMode;
  sources?: SearchSource[];
  attachmentName?: string;
  attachmentPreview?: string;
  feedback?: 'up' | 'down' | 'none';
  createdAt: number;
}

export interface ChatThread {
  id: string;
  title: string;
  reasoningMode: ReasoningMode;
  preview: string;
  messageCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface MemoryItem {
  id: string;
  category: MemoryCategory;
  factType: MemoryFactType;
  title: string;
  content: string;
  source: string;
  keywords: string;
  createdAt: number;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  notes: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  category: string;
  recurrence: TaskRecurrence;
  followUp: boolean;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  reminderMinutes: number;
  createdAt: number;
  updatedAt: number;
}

export interface GeneratedFile {
  id: string;
  name: string;
  extension: string;
  mimeType: string;
  content: string;
  sizeBytes: number;
  createdAt: number;
  updatedAt: number;
}

export interface ActivityLog {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  status: ActivityStatus;
  createdAt: number;
}

export interface ConnectorItem {
  id: string;
  name: string;
  description: string;
  status: ConnectorStatus;
  category: 'google' | 'android' | 'device' | 'cloud';
  permissionNote: string;
  requiresConfirmation?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: 'reminder' | 'deadline' | 'calendar' | 'connector' | 'system';
  priority: 'normal' | 'high';
  read: boolean;
  createdAt: number;
}

export interface CreatedImageItem {
  id: string;
  prompt: string;
  style: string;
  aspectRatio: string;
  resolution: string;
  dataUrl: string;
  createdAt: number;
}

export interface CodeProject {
  id: string;
  name: string;
  language: string;
  code: string;
  updatedAt: number;
}

export interface ImranUISpec {
  type: 'quiz' | 'true_false' | 'form' | 'checklist' | 'buttons' | 'card' | 'chart' | 'table' | 'confirm' | 'game';
  title: string;
  description?: string;
  question?: string;
  options?: Array<{ id: string; label: string; value?: string }>;
  correctOptionId?: string;
  explanation?: string;
  fields?: Array<{ id: string; label: string; type: 'text' | 'number' | 'date' | 'select' | 'slider' | 'radio'; options?: string[]; min?: number; max?: number; value?: string }>;
  rows?: string[][];
  columns?: string[];
  chartData?: Array<{ label: string; value: number }>;
  action?: { kind: 'create_task' | 'create_event' | 'save_memory' | 'open_app' | 'send_email' | 'navigate'; payload: Record<string, string> };
}

export type StorageProvider = 'yandex' | 'google' | 'local' | 'single' | 'ai_gen' | 'direct_url';

export type ContentSourceType = 'local' | 'single' | 'google' | 'yandex' | 'ai_gen' | 'direct_url';

export type TextSourceType = 'ai_gen' | 'fixed_template' | 'no_caption';

export type FileOrderType = 'random' | 'sequential';

export type PublishMode = 'auto' | 'semi_approval' | 'telegram_scheduled' | 'single';

export type PlatformId = 'telegram' | 'instagram' | 'threads' | 'vk' | 'x' | 'facebook';

export interface CustomEmojiItem {
  label: string;
  id: string;
}

export interface AutoPostingSchedule {
  days: number[]; // 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
  times: string[]; // e.g. ["10:00", "15:00", "20:00"]
  jitterMinutes: number; // e.g. 0, 10, 15, 30, 45, 60
}

export interface PlatformSettings {
  telegramToken: string;
  telegramChatId: string;
  adminChatId?: string;
  
  instagramAccessToken: string;
  instagramAccountId: string;

  threadsAccessToken?: string;
  threadsUserId?: string;

  vkAccessToken?: string;
  vkGroupId?: string;

  xApiKey?: string;
  xApiSecret?: string;

  facebookPageToken?: string;
  facebookPageId?: string;
}

export interface PlatformAccount {
  id: string; // e.g. "telegram-1", "telegram-2"
  platform: PlatformId;
  name: string; // e.g. "Telegram #1"
  telegramToken?: string;
  telegramChatId?: string;
  instagramAccessToken?: string;
  instagramAccountId?: string;
  threadsAccessToken?: string;
  threadsUserId?: string;
  vkAccessToken?: string;
  vkGroupId?: string;
  xApiKey?: string;
  xApiSecret?: string;
  facebookPageToken?: string;
  facebookPageId?: string;
}

export interface AppConfig {
  contentSource: ContentSourceType;
  singleFilePath?: string;
  provider: StorageProvider;
  yandexToken: string;
  yandexPath: string;
  googleServiceAccount: string; // JSON string
  googleFolderId: string;
  
  // Text Source Settings
  textSource: TextSourceType;
  geminiPrompt: string;
  captionTemplate?: string;
  geminiApiKey?: string;
  aiPrompt?: string;
  titlePrefix?: string;
  hashtags?: string;
  fallbackCaption?: string;
  useCustomEmoji?: boolean;
  customEmojiList?: CustomEmojiItem[];

  // File Manager Sequence Settings
  fileOrder: FileOrderType;
  doNotReuse: boolean;
  hiddenFiles?: string[];

  // Enabled Platforms & Accounts
  platforms: Record<PlatformId, boolean>;
  platformCounts?: Partial<Record<PlatformId, number>>;
  platformAccounts?: PlatformAccount[];
  
  // Platform API Credentials
  telegramToken: string;
  telegramChatId: string;
  adminChatId?: string;
  instagramAccessToken: string;
  instagramAccountId: string;
  threadsAccessToken?: string;
  threadsUserId?: string;
  vkAccessToken?: string;
  vkGroupId?: string;
  xApiKey?: string;
  xApiSecret?: string;
  facebookPageToken?: string;
  facebookPageId?: string;

  activeDestination: PlatformId;
  publishToTelegram?: boolean;
  publishToInstagram?: boolean;

  // Operating Mode
  publishMode?: PublishMode; // 'single' | 'auto' | 'semi_approval' | 'telegram_scheduled'
  
  // Scheduler Settings
  scheduleType?: 'everyday' | 'minutes' | 'hours' | 'days_of_week' | 'random';
  scheduleIntervalMinutes?: number;
  scheduleIntervalHours?: number;
  scheduledTargetTime?: string;
  scheduleInterval: number; // in minutes (fallback)
  scheduleMode?: 'schedule' | 'interval';
  schedule?: AutoPostingSchedule;
  enableWorkingHours?: boolean;
  workingHoursStart?: string; // e.g., "09:00"
  workingHoursEnd?: string; // e.g., "22:00"
  timezone?: string; // IANA timezone name (e.g., 'Europe/Moscow')

  isActive: boolean;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'paused' | 'idle';
  config: AppConfig;
  createdAt: string;
  updatedAt: string;
  stats: {
    totalPublished: number;
    todayPublished: number;
    errorsCount: number;
    queueCount: number;
    nextPostTime?: string;
  };
}

export interface LogEntry {
  id: string;
  fileName: string;
  source: StorageProvider;
  publishedAt: string;
  telegramMessageId?: number;
  instagramMediaId?: string;
  destination?: PlatformId;
  publishMode?: PublishMode;
  scheduledFor?: string;
  status: 'success' | 'failed' | 'sent_for_approval' | 'scheduled' | 'cancelled';
  caption: string;
  postUrl?: string;
  error?: string;
}

export interface QueueItem {
  id: string;
  fileName: string;
  scheduledTime: string;
  caption: string;
  platforms: PlatformId[];
  status: 'pending' | 'posting' | 'failed';
}

export interface StatusInfo {
  isActive: boolean;
  lastCheck?: string;
  nextPost?: string;
  totalPublished: number;
  errorsCount?: number;
  todayCount?: number;
  queueCount?: number;
}

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  downloadUrl?: string;
}


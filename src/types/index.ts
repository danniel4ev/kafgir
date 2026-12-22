export type AIProvider = 'openai' | 'gemini' | 'claude';

export interface QuotaHistoryItem {
  timestamp: number;
  tokensUsed: number;
  requestsCount: number;
  costUsd?: number;
}

export interface LimitMetric {
  name: string; // "Session (5hr)" or "Hourly / 5-Hour"
  remainingPercent: number; // e.g. 94 or 100
  usedPercent: number; // e.g. 6 or 0
  resetLabel: string; // e.g. "Resets in 3h" or "2:55 PM" or "Nov 1"
  resetsAt?: string; // ISO string e.g. "2026-10-25T10:19:59Z"
  resetTimestamp?: number;
  /** False when the tool doesn't expose this number; the UI shows "no data" instead of a guess. */
  available?: boolean;
}

export interface ProviderQuota {
  // 2 Types of Usage required by user:
  sessionLimit: LimitMetric; // Hourly / 5-Hour Session Quota
  weeklyLimit: LimitMetric; // Weekly 7-Day Quota

  // Remaining Quota & Plan details:
  planName: string; // e.g. "Google AI Pro", "Claude pro", "ChatGPT Plus / Team"
  remainingQuotaLabel?: string;
  extraUsageInfo?: string; // e.g. "Gemini: 100% • Claude/GPT: 100%"

  // Legacy / supplemental telemetry:
  requestsLimit: number;
  requestsRemaining: number;
  tokensLimit: number;
  tokensRemaining: number;
  creditBalanceUsd?: number;
  creditTotalUsd?: number;
  resetTimeRemaining: string; // e.g. "3h 42m" or "52s"
  resetTimestamp: number;
  history: QuotaHistoryItem[];
  status: 'healthy' | 'warning' | 'critical';
  tierName: string;
  /** 'live' = read from the tool's own cache; 'none' = no real data available. */
  source?: 'live' | 'none';
  updatedAt?: number;
  /** True when the numbers are a last-known reading rather than a fresh one. */
  stale?: boolean;
  /** When these numbers came from the provider's usage API; unset for cache/log-derived readings. */
  liveAt?: number;
  /** When Kafgir last asked for this account's usage while it was not the active one. */
  checkedAt?: number;
}

export interface AccountProfile {
  id: string;
  name: string;
  provider: AIProvider;
  email: string;
  tier: string;
  avatarSeed: string;
  isActive: boolean;
  colorAccent?: string;
  /** True when a login for this account is saved in the vault (or is the live one). */
  hasLogin: boolean;
  loginSavedAt?: number;
  quota: ProviderQuota;
  notes?: string;
  lastUsedTimestamp: number;
  /** When Kafgir last switched this account in; older usage data belongs to another account. */
  activeSince?: number;
}

export interface GlobalPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  profileIds: {
    openai: string;
    gemini: string;
    claude: string;
  };
}

export interface LiveSkill {
  name: string;
  /** When the agent loaded it in this session. */
  loadedAt: number;
  /** Loaded during the turn the agent is working on right now. */
  inUse: boolean;
  origin?: 'user' | 'plugin' | 'builtin' | 'project';
}

/** An open agent session that has loaded at least one skill. */
export interface LiveSession {
  id: string;
  /** Project folder, thread title or chat name. */
  label: string;
  /** The agent is working on a turn right now. */
  busy: boolean;
  lastActivity: number;
  skills: LiveSkill[];
}

export interface SkillReport {
  sessions: LiveSession[];
  /** Open sessions, including ones with no skills loaded. */
  openSessions: number;
  /** Most recent skill load seen, for the empty state. */
  lastUsed?: { name: string; at: number };
  /** Why nothing can be shown (e.g. sqlite3 missing). */
  note?: string;
}

export interface TelemetryState {
  profiles: AccountProfile[];
  globalPresets: GlobalPreset[];
  activePresetId?: string;
  lastUpdated: number;
  soundEnabled: boolean;
  fieryIntensity: 'adaptive' | 'hyper' | 'calm' | 'minimal';
  autoSwapCli: boolean;
  isDevelopment?: boolean;
  pendingLogin?: PendingLoginInfo;
  skills?: Partial<Record<AIProvider, SkillReport>>;
  /** Kafgir's status-line script is feeding it Claude Code's live usage limits. */
  claudeLiveUsage?: boolean;
}

export interface PendingLoginInfo {
  provider: AIProvider;
  startedAt: number;
}

export interface WebviewMessage {
  type:
    | 'ready'
    | 'switchAccount'
    | 'switchPreset'
    | 'addAccount'
    | 'signIn'
    | 'cancelLogin'
    | 'updateProfile'
    | 'deleteProfile'
    | 'openExternalUrl'
    | 'refreshQuotas'
    | 'scanAccounts'
    | 'simulateTokenBurn'
    | 'toggleSound'
    | 'toggleAutoSwapCli'
    | 'restartExtensionHost'
    | 'enableClaudeLiveUsage';
  payload?: any;
}

export interface ExtensionMessage {
  type:
    | 'telemetryUpdate'
    | 'switchSuccess'
    | 'switchError'
    | 'switchAuthRequired'
    | 'openManageProfiles'
    | 'quotaRefreshed'
    | 'scanSuccess'
    | 'notification';
  payload?: any;
}

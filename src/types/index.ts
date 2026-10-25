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
    | 'restartExtensionHost';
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

export type AIProvider = 'openai' | 'gemini' | 'claude';

export type CompanionId =
  | 'cat'
  | 'fox'
  | 'duck'
  | 'shiba'
  | 'axolotl'
  | 'jumper'
  | 'slime'
  | 'ghostie'
  | 'invader'
  | 'knight'
  | 'codex-bot'
  | 'agy-bird'
  | 'claude-crab';

export type CompanionMode = 'all' | 'stage' | 'perches' | 'off';
export type CompanionFrequency = 'calm' | 'normal' | 'lively';
export type CompanionMood = 'active' | 'typing' | 'sleepy' | 'frozen' | 'celebrate' | 'warning' | 'critical';

export interface CompanionSettings {
  mode: CompanionMode;
  character: 'auto' | CompanionId;
  maxPets: number;
  frequency: CompanionFrequency;
  typingReactive: boolean;
  speechBubbles: boolean;
}

export type OutfitId = 'beanie' | 'cap' | 'party' | 'headphones' | 'wizard' | 'halo' | 'crown';

/** What companions have earned so far. Kept in ~/.kafgir/companions.json. */
export interface Growth {
  xp: number;
  /** Finished agent turns. */
  turns: number;
  /** Days in a row with a finished turn, as of `lastDay`. */
  streak: number;
  bestStreak: number;
  /** Local date of the last finished turn, YYYY-MM-DD. */
  lastDay: string;
  /** 'auto' wears the latest one earned. */
  outfit: 'auto' | 'none' | OutfitId;
}

export interface CompanionState {
  growth?: Growth;
  settings: CompanionSettings;
  activeCharacter: CompanionId;
  mood: CompanionMood;
  /** Normalized 0..1 burst rate derived strictly from edit timestamps (never content). */
  typingRate: number;
  isLateNight: boolean;
  sessionMinutes: number;
  wellnessTick: number;
  busyProviders: AIProvider[];
  quotaAlert: 'healthy' | 'warning' | 'critical';
  lastSwitchAt?: number;
  lastSwitchProvider?: AIProvider;
  /** Human-readable reason for the current mood, shown on hover. */
  statusText: string;
}

export interface QuotaHistoryItem {
  at: number;
  /** Percent used of each window at that time. */
  session?: number;
  weekly?: number;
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

/** One open agent session, with or without skills. */
export interface AgentTurn {
  id: string;
  label: string;
  /** 'stalled': a turn was left open but nothing has happened for a while. */
  state: 'working' | 'waiting' | 'stalled' | 'idle';
  /** What it's waiting on, in the tool's own words (Claude Code only). */
  waitingFor?: string;
  /** Folder it's working in, when known. */
  cwd?: string;
}

export interface TokenCount {
  /** Tokens the model produced. */
  written: number;
  /** Tokens sent to it, including cached ones. */
  read: number;
}

export interface UsageReport {
  /** Oldest first, one per calendar day. */
  days: { date: string; openai: TokenCount; claude: TokenCount }[];
  /** Most written first. */
  projects: ProjectUsage[];
  /** The last 7 days, for the recap. */
  week: { projects: ProjectUsage[]; skills: { name: string; uses: number }[] };
}
export interface ProjectUsage {
  name: string;
  openai: TokenCount;
  claude: TokenCount;
}

export interface SkillReport {
  turns?: AgentTurn[];
  sessions: LiveSession[];
  /** Open sessions, including ones with no skills loaded. */
  openSessions: number;
  /** Working sessions right now, including ones that haven't loaded a skill. */
  busySessions?: number;
  /** Last time a working session wrote anything. Drives the animation only; never a reason to re-render. */
  activeAt?: number;
  /** Most recent skill load seen, for the empty state. */
  lastUsed?: { name: string; at: number };
  /** Why nothing can be shown (e.g. sqlite3 missing). */
  note?: string;
}

/** Whether an agent is mid-turn, and how long ago it last produced output (relative, so clocks needn't match). */
export interface ProviderActivity {
  busy: boolean;
  quietMs: number;
}
export type ActivityState = Partial<Record<AIProvider, ProviderActivity>>;

export interface TelemetryState {
  profiles: AccountProfile[];
  globalPresets: GlobalPreset[];
  activePresetId?: string;
  lastUpdated: number;
  soundEnabled: boolean;
  fieryIntensity: 'adaptive' | 'hyper' | 'calm' | 'minimal';
  isDevelopment?: boolean;
  pendingLogin?: PendingLoginInfo;
  skills?: Partial<Record<AIProvider, SkillReport>>;
  activity?: ActivityState;
  /** Kafgir's status-line script is feeding it Claude Code's live usage limits. */
  claudeLiveUsage?: boolean;
  /** Live state for animated coding companions in webviews & status bar. */
  companions?: CompanionState;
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
    | 'toggleSound'
    | 'loadUsage'
    | 'restartExtensionHost'
    | 'enableClaudeLiveUsage'
    | 'cycleCompanion'
    | 'pickCompanion'
    | 'companionInteract'
    | 'openStage'
    | 'openProject'
    | 'handoff'
    | 'saveRecap'
    | 'pickOutfit';
  payload?: any;
}

export interface ExtensionMessage {
  type:
    | 'telemetryUpdate'
    | 'activityUpdate'
    | 'usageReport'
    | 'switchSuccess'
    | 'switchError'
    | 'switchAuthRequired'
    | 'openManageProfiles'
    | 'openPlan'
    | 'openRecap'
    | 'quotaRefreshed'
    | 'scanSuccess'
    | 'notification'
    | 'companionEvent';
  payload?: any;
}

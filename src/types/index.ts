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
  name: string;
  remainingPercent: number;
  usedPercent: number;
  /** "Resets in 3h 12m" */
  resetLabel: string;
  resetTimestamp?: number;
  /** False when the tool doesn't expose this number; the UI shows "no data" instead of a guess. */
  available?: boolean;
}

export interface ProviderQuota {
  /** The 5-hour window. */
  sessionLimit: LimitMetric;
  /** The 7-day window. */
  weeklyLimit: LimitMetric;
  /** "Google AI Pro", "ChatGPT Plus" */
  planName: string;
  /** More about these numbers, or why there are none. */
  extraUsageInfo?: string;
  history: QuotaHistoryItem[];
  status: 'healthy' | 'warning' | 'critical';
  /** 'live' = numbers from the tool or its provider; 'none' = nothing to show. */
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
  isActive: boolean;
  /** True when a login for this account is saved in the vault (or is the live one). */
  hasLogin: boolean;
  loginSavedAt?: number;
  quota: ProviderQuota;
  /** When Kafgir last switched this account in; older usage data belongs to another account. */
  activeSince?: number;
}

/** One account per tool, switched to together. */
export interface Preset {
  id: string;
  name: string;
  /** A tool without an account here is left as it is. */
  profileIds: Partial<Record<AIProvider, string>>;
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

export interface AppState {
  profiles: AccountProfile[];
  soundEnabled: boolean;
  fieryIntensity: 'adaptive' | 'hyper' | 'calm' | 'minimal';
  isDevelopment?: boolean;
  pendingLogin?: PendingLoginInfo;
  skills?: Partial<Record<AIProvider, SkillReport>>;
  activity?: ActivityState;
  /** Kafgir's status-line script is feeding it Claude Code's live usage limits. */
  claudeLiveUsage?: boolean;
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
    | 'addAccount'
    | 'signIn'
    | 'cancelLogin'
    | 'deleteProfile'
    | 'refreshQuotas'
    | 'scanAccounts'
    | 'toggleSound'
    | 'loadUsage'
    | 'restartExtensionHost'
    | 'enableClaudeLiveUsage'
    | 'cycleCompanion'
    | 'pickCompanion'
    | 'companionInteract'
    | 'openProject'
    | 'handoff'
    | 'presets'
    | 'saveRecap'
    | 'pickOutfit';
  payload?: any;
}

export interface ExtensionMessage {
  type:
    | 'stateUpdate'
    | 'activityUpdate'
    | 'usageReport'
    | 'switchSuccess'
    | 'switchError'
    | 'openPlan'
    | 'openRecap'
    | 'scanSuccess'
    | 'notification'
    | 'companionEvent';
  payload?: any;
}

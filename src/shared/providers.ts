import { AIProvider } from '../types';

export const PROVIDERS: AIProvider[] = ['openai', 'gemini', 'claude'];

export const isProvider = (v: unknown): v is AIProvider => PROVIDERS.includes(v as AIProvider);

/** Short names, for lists and sentences. */
export const TOOL_NAME: Record<AIProvider, string> = { openai: 'Codex', gemini: 'AntiGravity', claude: 'Claude' };

/** Full names. */
export const PROVIDER_LABEL: Record<AIProvider, string> = { ...TOOL_NAME, claude: 'Claude Code' };

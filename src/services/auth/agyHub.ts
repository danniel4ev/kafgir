import { findAgyHubs, AgyHub } from './processes';

export type HubAddress = Pick<AgyHub, 'port' | 'csrfToken'>;

/**
 * Read-only client for the local API of AntiGravity's `agy --hub` process
 * (the same one the AntiGravity extension talks to). Used to ask which account
 * AntiGravity is really using and how much of its quota is left.
 */

export interface AgyUser {
  email?: string;
  name?: string;
  planName?: string;
  /** Full plan label, e.g. "Google AI Pro" or "Antigravity Starter Quota". */
  tier?: string;
}

export interface AgyBucket {
  window: '5h' | 'weekly' | string;
  remainingFraction: number;
  resetTime?: string;
}

export interface AgyQuotaGroup {
  displayName: string;
  buckets: AgyBucket[];
}

async function pickHub(): Promise<AgyHub | undefined> {
  const hubs = (await findAgyHubs()).filter((h) => h.port && h.csrfToken && !h.orphan);
  // Prefer the hub started by this window's AntiGravity extension.
  return hubs.find((h) => h.ours) ?? hubs[hubs.length - 1];
}

async function call<T>(hub: HubAddress | undefined, method: string): Promise<T | undefined> {
  if (!hub) return undefined;
  try {
    const res = await fetch(
      `http://127.0.0.1:${hub.port}/exa.language_server_pb.LanguageServerService/${method}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'X-Codeium-Csrf-Token': hub.csrfToken
        },
        body: '{}',
        signal: AbortSignal.timeout(5000)
      }
    );
    if (!res.ok) return undefined;
    return (await res.json()) as T;
  } catch {
    return undefined;
  }
}

/** The account AntiGravity is signed in with right now, or undefined if it can't be reached. */
export const agyCurrentUser = async () => currentUser(await pickHub());

/** Quota groups (e.g. "Gemini Models", "Claude and GPT models"), each with 5h and/or weekly buckets. */
export const agyQuotaSummary = async () => quotaSummary(await pickHub());

export async function currentUser(hub: HubAddress | undefined): Promise<AgyUser | undefined> {
  const r = await call<any>(hub, 'GetUserStatus');
  const s = r?.userStatus;
  if (!s) return undefined;
  return { email: s.email, name: s.name, planName: s.planStatus?.planInfo?.planName, tier: s.userTier?.description };
}

export async function quotaSummary(hub: HubAddress | undefined): Promise<AgyQuotaGroup[] | undefined> {
  const r = await call<any>(hub, 'RetrieveUserQuotaSummary');
  const groups = r?.response?.groups;
  if (!Array.isArray(groups)) return undefined;
  return groups.map((g: any) => ({
    displayName: String(g.displayName ?? ''),
    buckets: Array.isArray(g.buckets)
      ? g.buckets
          .filter((b: any) => b && b.window)
          // Proto JSON drops zero values: a missing fraction means the limit is used up.
          .map((b: any) => ({
            window: b.window,
            remainingFraction: typeof b.remainingFraction === 'number' ? b.remainingFraction : 0,
            resetTime: b.resetTime
          }))
      : []
  }));
}

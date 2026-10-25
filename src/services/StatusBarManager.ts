import * as vscode from 'vscode';
import { AccountManager } from './AccountManager';
import { TelemetryState } from '../types';

export class StatusBarManager {
  private statusBarItem: vscode.StatusBarItem;

  constructor(private accountManager: AccountManager) {
    this.statusBarItem = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      100
    );
    this.statusBarItem.command = 'kafgir.switchAccount';
    this.statusBarItem.tooltip = 'Kafgir (کفگیر): Click to 1-Click Switch AI Accounts or open Command Center';

    accountManager.onDidUpdate((state) => {
      this.update(state);
    });

    this.update(accountManager.getTelemetryState());
    this.statusBarItem.show();
  }

  public update(state: TelemetryState): void {
    const codex = state.profiles.find((p) => p.provider === 'openai' && p.isActive);
    const agy = state.profiles.find((p) => p.provider === 'gemini' && p.isActive);
    const claude = state.profiles.find((p) => p.provider === 'claude' && p.isActive);

    // Lowest remaining window, only when the tool reported real numbers.
    const getPct = (p: any): number | null => {
      if (!p?.quota || p.quota.source !== 'live') return null;
      const vals = [p.quota.sessionLimit, p.quota.weeklyLimit]
        .filter((m: any) => m && m.available !== false)
        .map((m: any) => m.remainingPercent);
      return vals.length ? Math.min(...vals) : null;
    };

    const codexPct = getPct(codex);
    const agyPct = getPct(agy);
    const claudePct = getPct(claude);

    let hasCritical = false;
    let hasWarning = false;

    [codex, agy, claude].forEach((p) => {
      if (p?.quota?.status === 'critical') hasCritical = true;
      if (p?.quota?.status === 'warning') hasWarning = true;
    });

    const fireIcon = hasCritical ? '$(flame)' : '$(zap)';
    const parts: string[] = [];
    if (codexPct !== null) parts.push(`C:${codexPct}%`);
    if (agyPct !== null) parts.push(`A:${agyPct}%`);
    if (claudePct !== null) parts.push(`Cl:${claudePct}%`);

    this.statusBarItem.text = `${fireIcon} Kafgir ${parts.length > 0 ? parts.join(' | ') : 'Connected'}`;

    if (hasCritical) {
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    } else if (hasWarning) {
      this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    } else {
      this.statusBarItem.backgroundColor = undefined;
    }

    const codexName = codex ? `${codex.name} (${codex.email})` : 'Not linked';
    const agyName = agy ? `${agy.name} (${agy.email})` : 'Not linked';
    const claudeName = claude ? `${claude.name} (${claude.email})` : 'Not linked';

    this.statusBarItem.tooltip = new vscode.MarkdownString(
      `### 🔥 Kafgir (کفگیر) AI Command Center\n\n` +
      `**Active Accounts & Quota Remaining:**\n` +
      `- **GPT Codex**: ${codexPct !== null ? `\`${codexPct}%\`` : 'no usage data'} — *${codexName}*\n` +
      `- **AntiGravity**: ${agyPct !== null ? `\`${agyPct}%\`` : 'no usage data'} — *${agyName}*\n` +
      `- **Claude Code**: ${claudePct !== null ? `\`${claudePct}%\`` : 'no usage data'} — *${claudeName}*\n\n` +
      `*Click to switch accounts in 1-click or open full command center.*`
    );
  }

  public dispose(): void {
    this.statusBarItem.dispose();
  }
}

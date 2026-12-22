# 🔥 Kafgir (کفگیر): AI Quota Commander & 1-Click Multi-Account Switcher

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platforms-VS%20Code%20%7C%20AntiGravity%20%7C%20Cursor%20%7C%20Code--OSS-7928CA.svg)](https://github.com/danniel4ev/kafgir)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9+-3178C6.svg)](https://www.typescriptlang.org/)
[![Version](https://img.shields.io/badge/Version-1.1.4-00FF88.svg)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/danniel4ev/kafgir/pulls)

> **The ultimate multi-AI quota telemetry command center and instantaneous 1-click account switcher for GPT Codex, AntiGravity (AGY), and Claude Code.**

![Kafgir Production Dashboard](media/kafgir_production_dashboard.png)

---

## ✨ Features

### 1. 🔍 Real System Account Auto-Discovery
- **Real logins, not API keys**: Kafgir saves the login each tool creates when you sign in, and puts it back when you switch:
  - **Claude Code**: macOS Keychain item `Claude Code-credentials` (Windows/Linux: `~/.claude/.credentials.json`), plus the account info in `~/.claude.json`. Machine-wide MCP server tokens are left alone.
  - **Codex**: `~/.codex/auth.json` (respects `CODEX_HOME`).
  - **AntiGravity / Gemini**: the system keychain item `gemini` (account `antigravity-unified`, or `antigravity` for logins made before agy 1.6), the `~/.gemini/antigravity-unified-session` flag that picks between them, their `~/.gemini/jetski-standalone-oauth-token*` files, `~/.gemini/oauth_creds.json` and `~/.gemini/google_accounts.json`.
- **Switching**: Saves the current login (with its latest refreshed tokens), copies the target account's saved login in, checks it belongs to the right email, then restarts extensions.
- **Adding an account**: Saves the current login, signs the tool out and restarts extensions. Sign in in the tool's own panel; Kafgir picks the new login up automatically, even across the restart. Cancel (or a 15-minute timeout) puts the previous account back.
- **Automated Snapshots**: Every swap automatically creates a timestamped backup in `~/.kafgir/backups/<provider>/` before applying changes.
- **Account Vault**: Stores additional saved accounts securely in `~/.kafgir/profiles/<provider>/` with `0600` file permissions.

### 2. ⚡ Dual-Tier Quota Telemetry (Hourly & Weekly)
- **Two Distinct Usage Gauges for Every AI Provider**:
  - **⚡ Hourly / 5-Hour Session Quota**:
    - Remaining & used percentages with glowing neon fill bar.
    - Live countdown or target reset timestamp (e.g. `⏳ Resets in 3h`, `⏳ 2:55 PM`, `⏳ 100% Remaining`).
  - **📅 Weekly (7-Day) Quota**:
    - Remaining & used percentages with glowing neon fill bar.
    - Live countdown or target reset date (e.g. `📅 Resets in 5d`, `📅 Nov 1`, `📅 100% Remaining`).
- **Plan & Remaining Quota Details**:
  - Displays authenticated user plan (`Google AI Pro`, `ChatGPT Plus`, `Claude pro`).
  - Provider model breakdowns (e.g. Gemini 100% vs Claude/GPT 100% in Antigravity, Skills usage % in Claude Code).
- **Living bubbles**: Behind each gauge, bubbles shift from green through amber to red as the limit runs down. While that tool's agent is working they are drawn into the top of the card, hardest right after it produces output. Set how lively they are with `kafgir.fieryIntensity`.
- **Forecast**: "At this pace, empty in 48 min", or that it lasts until the reset. Shown once there's enough recent usage to judge.

### 3. 🧪 Venom Symbiote Buttons & Cyberpunk HUD
- **Living Symbiote Border**: Organic fluid morphing edges using SVG gooey matrix filters (`feGaussianBlur` + `feColorMatrix`), with dynamic iridescent sheen transitioning between alien violet (`#9D4EDD`) and venom bio-green (`#00FF88`).
- **Reactive Cursor Physics**: Fluid surface tension that flexes toward cursor interactions and snaps with elastic spring damping.
- **Web Audio API Soundscape**: Procedurally synthesized cyber acoustic feedback (venom squelch, holographic harmonic switch chime, token burn ignition, telemetry sync chirps) with a toggleable mute switch.

### 4. 📊 Status Bar & QuickPick Integration
- Live glanceable badge in the IDE bottom bar:
  - `$(flame) Kafgir C:84% | A:92% | Cl:82%`
- Clicking the status bar or pressing `Cmd+Shift+P` -> `Kafgir: 1-Click Switch Account Profile` opens a rapid QuickPick menu for switching profiles without leaving your code editor.

### 5. 🔔 Alerts
- **Low quota**: One warning when the signed-in account drops to 15% of a limit, with a button to switch to your account with the most left (`kafgir.lowQuotaAlert`).
- **Agent finished or needs you**: A system notification when a turn of a minute or more ends, or when Claude Code needs your approval or an answer. By default only while you're in another app (`kafgir.agentNotifications`, `kafgir.agentNotificationsMinSeconds`). On Windows it appears inside VS Code.

### 6. 📈 Usage History
- **Usage** in the header shows the last 14 days: tokens per day and per project for Claude Code and Codex, counted from the logs those tools keep on your computer. AntiGravity isn't included, because it doesn't record token counts in a readable form.

### 7. 🐾 Coding Companions
- Pixel-art companions walk along the quota cards and across the **Kafgir Stage** in the bottom panel, and react when agents work. Choose one, or turn them off, with `Kafgir: Pick Coding Companion`.

- **They grow.** Every turn an agent finishes earns XP, with a bonus for the day's first one. Levels and day streaks unlock hats: `Kafgir: Pick Companion Outfit`. When a tool's quota is nearly gone, its companions look worn out.
- **Mission control.** On the Stage, each agent session that is working is a character with its project's name. It raises a hand when it needs you (Claude Code only) and says when it's done. Click it to go to that project.

### 8. 🧭 Plan
- **Plan** shows which account will last longest for a big task, judged by what's left, your recent pace and the next resets. A timeline shows when each account has room over the next 6 hours or 7 days.
- `Kafgir: Which Account Should I Use?` gives the same answer as a quick list. Where there's no recent pace to go by, estimates assume that a full 5-hour limit lasts 5 hours of work.

### 9. 🤝 Handoff
- When a tool runs out mid-task, `Kafgir: Hand Off a Task to Another Tool` writes up a recent session: what you asked, where it stopped, the files it edited, and uncommitted changes. The notes are copied, ready to paste into another tool.
- They're put together on your computer from the session log and git, without any AI model, and saved in `~/.kafgir/handoffs`. Things that look like passwords or keys are removed, but look the notes over before you share them.

### 10. 🗓️ Weekly Recap
- `Kafgir: Your Week with AI` draws a card of your last 7 days: tokens written, busiest day, top project and go-to skill. Save it as an image; the project name can be hidden. AntiGravity isn't counted, because it keeps no readable token counts.

### 11. ➕ Adding Accounts
1. Open **Manage Profiles** and choose **New Profile**, or run `Kafgir: Add New Account Profile`.
2. Pick the tool and, if you like, a nickname.
3. Sign in inside the tool itself. Kafgir notices and saves the login.

Already signed in somewhere? **Scan Accounts** saves the accounts your tools are using now.

---

## 🚀 Installation & Usage

### Inside VS Code / AntiGravity IDE / Cursor
1. Install the extension VSIX:
   ```bash
   code --install-extension kafgir-1.1.4.vsix
   ```
   *(Or in Antigravity / Cursor: Extensions view -> `...` -> Install from VSIX...)*
2. Click the **Kafgir** flame icon on the Activity Bar, or run `Cmd+Shift+P` and choose:
   - `Kafgir: Open Full Command Center`
   - `Kafgir: 1-Click Switch Account Profile`
   - `Kafgir: Which Account Should I Use?`
   - `Kafgir: Hand Off a Task to Another Tool`
   - `Kafgir: Auto-Detect System Accounts`
   - `Kafgir: Quick Switch Global Preset`

### Standalone Browser Dev Preview
You can run and inspect the full animated dashboard in any web browser:
```bash
# Build once, then start the local preview server
npm run compile && npm run build
npm run preview
# Open http://localhost:4789 (or http://localhost:4789/?sidebar for the narrow layout)
```

### Development & Build
```bash
# Install dependencies
npm install

# Compile TypeScript and bundle extension with esbuild
npm run build

# Type-check and run the tests (the keychain tests only run on macOS)
npm test

# Package extension into .vsix
npm run package
```

---

## 🔒 Security & Privacy
- Saved logins live in `~/.kafgir/vault/<tool>/<account>/` (owner-only `0600` permissions on macOS/Linux). `profiles.json` holds no secrets or tokens.
- No API keys, credentials, or telemetry data are ever sent to external third-party servers.
- Usage history is counted on your computer from logs the tools already keep. The panels load nothing from the internet, fonts included.
- Automatic backups ensure you can always restore prior CLI states from `~/.kafgir/backups/`.

---

## 🤝 Contributing

Contributions, bug reports, and feature suggestions are welcome!
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "feat: add amazing feature"`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

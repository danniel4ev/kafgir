# 🔥 Kafgir (کفگیر): AI Quota Commander & 1-Click Multi-Account Switcher

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platforms-VS%20Code%20%7C%20AntiGravity%20%7C%20Cursor%20%7C%20Code--OSS-7928CA.svg)](https://github.com/danniel4ev/kafgir)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9+-3178C6.svg)](https://www.typescriptlang.org/)
[![Version](https://img.shields.io/badge/Version-1.0.0-00FF88.svg)](package.json)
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
- **Fiery JSON Combustion Particles**: Real-time Canvas 2D simulation displaying rising flame particles and floating JSON data glyphs (`{"tpm": 92%}`, `0x7F`, `STREAM`, `REFILL`).
- **Dynamic Energy Spectrum**:
  - `> 70% Quota Remaining`: Serene, ethereal cyan/blue-white plasma flame.
  - `30% - 70% Quota Remaining`: Roaring sun-gold/orange solar flare.
  - `< 30% Quota Remaining`: Raging volcanic crimson firestorm alerting you to impending rate limits.

### 3. 🧪 Venom Symbiote Buttons & Cyberpunk HUD
- **Living Symbiote Border**: Organic fluid morphing edges using SVG gooey matrix filters (`feGaussianBlur` + `feColorMatrix`), with dynamic iridescent sheen transitioning between alien violet (`#9D4EDD`) and venom bio-green (`#00FF88`).
- **Reactive Cursor Physics**: Fluid surface tension that flexes toward cursor interactions and snaps with elastic spring damping.
- **Web Audio API Soundscape**: Procedurally synthesized cyber acoustic feedback (venom squelch, holographic harmonic switch chime, token burn ignition, telemetry sync chirps) with a toggleable mute switch.

### 4. 📊 Status Bar & QuickPick Integration
- Live glanceable badge in the IDE bottom bar:
  - `$(flame) Kafgir C:84% | A:92% | Cl:82%`
- Clicking the status bar or pressing `Cmd+Shift+P` -> `Kafgir: 1-Click Switch Account Profile` opens a rapid QuickPick menu for switching profiles without leaving your code editor.

### 5. ➕ Adding New Accounts (AntiGravity, Codex, Claude)
Kafgir makes adding additional accounts effortless with 4 methods:
1. **Visual Dashboard Form (`+ ADD PROFILE`)**:
   - Click `+ ADD PROFILE` at the top right of the dashboard.
   - Choose your provider (`AntiGravity / Gemini`, `GPT Codex / OpenAI`, `Claude Code`).
   - Enter your account nickname, email ID, and plan.
   - Click **Save & Register** — the account appears immediately in your provider column with a **1-Click Activate** button.
2. **Auto-Discovery via `SCAN ACCOUNTS`**:
   - When you log into another Google account in AntiGravity (via the IDE Accounts menu or `agy auth login`), Google saves them in `~/.gemini/google_accounts.json`.
   - Click **`🔍 SCAN ACCOUNTS`** in Kafgir, and all signed-in accounts are automatically discovered and imported.
3. **Command Palette Interactive Wizard**:
   - Press `Cmd+Shift+P` -> type `Kafgir: Add New Account Profile`.
   - Choose **Interactive Terminal / Quick Wizard** to enter provider, nickname, and email step-by-step.
4. **Offline JSON Vault**:
   - Drop any account configuration JSON into `~/.kafgir/profiles/gemini/`, `~/.kafgir/profiles/claude/`, or `~/.kafgir/profiles/openai/`. Kafgir's scanner automatically recognizes it.

---

## 🚀 Installation & Usage

### Inside VS Code / AntiGravity IDE / Cursor
1. Install the extension VSIX:
   ```bash
   code --install-extension kafgir-1.1.3.vsix
   ```
   *(Or in Antigravity / Cursor: Extensions view -> `...` -> Install from VSIX...)*
2. Click the **Kafgir** flame icon on the Activity Bar, or run `Cmd+Shift+P` and choose:
   - `Kafgir: Open Full Command Center`
   - `Kafgir: 1-Click Switch Account Profile`
   - `Kafgir: Auto-Detect System Accounts`
   - `Kafgir: Quick Switch Global Preset`

### Standalone Browser Dev Preview
You can run and inspect the full animated dashboard in any web browser:
```bash
# Start the local preview server
npm run preview
# Open http://localhost:4789 in your browser
```

### Development & Build
```bash
# Install dependencies
npm install

# Compile TypeScript and bundle extension with esbuild
npm run build
npm run compile

# Run the tests (macOS)
npm test

# Package extension into .vsix
npm run package
```

---

## 🔒 Security & Privacy
- Saved logins live in `~/.kafgir/vault/<tool>/<account>/` (owner-only `0600` permissions on macOS/Linux). `profiles.json` holds no secrets or tokens.
- No API keys, credentials, or telemetry data are ever sent to external third-party servers.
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

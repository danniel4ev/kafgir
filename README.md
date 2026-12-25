<img src="media/icon.png" width="96" alt="">

# Kafgir (کفگیر)

See how much of your Codex, AntiGravity and Claude Code limits is left, and switch between accounts, without leaving the editor. For VS Code, AntiGravity IDE, Cursor and other VS Code-based editors.

A *kafgir* is the skimmer you serve Persian rice with. When something has run out, you say «کفگیر خورد ته دیگ!»: the skimmer hit the bottom of the pot. This one tells you before it does.

![The Kafgir dashboard: three quota cards, one nearly empty with a golden rice crust showing, one used up](media/kafgir_dashboard.png)

*The accounts in the picture are made up.*

## What it does

- **Limits at a glance.** The 5-hour and weekly limits of each tool, in the sidebar, a dashboard tab and the status bar. With enough recent use to go by, it also says when you'll run out at this pace.
- **Account switching.** Sign in to each account once; after that, switch from the dashboard or with `Kafgir: Switch Account`.
- **Presets.** A set of accounts, one per tool, to switch to together. Add and edit them with `Kafgir: Switch or Edit Presets`.
- **Alerts.** A warning when an account runs low, with a button to switch to one that has more. A notification when an agent finishes a long turn or (Claude Code only) needs you.
- **Plan.** Which account will last longest for a big task, and when each one has room again.
- **Handoff.** Writes up a session (what you asked, where it stopped, which files changed) so another tool can carry on. No AI model is involved. Things that look like passwords or keys are removed, but read it before you share it.
- **Usage and recap.** Tokens per day and project, counted from the logs Claude Code and Codex keep, and a card of your week to save as an image. AntiGravity keeps no readable token counts, so it isn't included.
- **Companions.** Pixel animals that walk on the quota cards and on a Stage in the bottom panel, where every working agent gets a character. They can be turned off.

## Install

Build the extension (Node 22) and install it:

```bash
npm ci
npm run package
code --install-extension kafgir-*.vsix
```

In other editors, use *Install from VSIX…* in the Extensions view.

Kafgir picks up the accounts your tools are signed in to. To add another, choose **Accounts → Add Account**: Kafgir saves the current login, signs the tool out and restarts extensions, and you sign in there as usual. If you cancel, the previous account comes back.

Everything else is in the Command Palette under `Kafgir`, and in the settings under `kafgir`.

## On Windows

Everything works except for a few limits:

- Live Claude usage needs [Git for Windows](https://git-scm.com/download/win).
- AntiGravity activity, skills and handoff need [`sqlite3`](https://sqlite.org/download.html) on your `PATH`.
- Limits of AntiGravity accounts you aren't signed in to can't be refreshed. This only works on macOS.
- Alerts about finished turns appear in the editor, not as system notifications.

## How switching works

Kafgir keeps a copy of the login each tool creates when you sign in. To switch, it saves the current login, puts the other one in its place, checks that it belongs to the right account, and restarts extensions so the tool loads it.

| Tool | Login it swaps |
| --- | --- |
| Claude Code | Keychain item `Claude Code-credentials` on macOS, `~/.claude/.credentials.json` elsewhere, and the account in `~/.claude.json`. MCP server tokens are left alone. |
| Codex | `~/.codex/auth.json`, or the one in `CODEX_HOME` |
| AntiGravity | Keychain item `gemini` and its token files in `~/.gemini` |

These are the tools' own formats, not public APIs, so an update to a tool can break switching until Kafgir catches up.

## Privacy

Kafgir has no server and no analytics: nothing is sent to its author. The panels load nothing from the internet.

**What it reads.** The logins of Claude Code, Codex and AntiGravity (tokens, email, name, plan), and the logs those tools keep, for activity, usage and handoffs. Logs are never uploaded.

**What it sends.** Only your access token and, for Codex, your account ID, to ask how much of your limits is left. It isn't anonymized: the service has to know whose limits to look up.

| For | Sent to |
| --- | --- |
| Claude Code | `api.anthropic.com` (Anthropic) |
| Codex | `chatgpt.com` (OpenAI) |
| AntiGravity | AntiGravity's own program on your computer, which asks Google |

These are US companies and may handle data in other countries; their own privacy policies apply.

**When.** In the background while the editor is open (`kafgir.pollInterval`, every 60 seconds by default, less often for accounts you aren't signed in to), and when you press Sync Quotas.

**What it keeps.** Saved logins in `~/.kafgir/vault`, and your account list and settings in `~/.kafgir`, until you remove the account or delete the folder. Logins are readable only by your user but are not encrypted, so treat that folder like a password.

**Optional.** Live Claude usage adds a small script to Claude Code's status line and keeps the one you had working.

## Development

```bash
npm run watch      # rebuild on change
npm test           # type checks and tests (some only run on macOS or Windows)
npm run preview    # the views in a browser, with made-up accounts
```

| Folder | What's in it |
| --- | --- |
| `src/services` | Accounts, quotas, alerts, session logs. `services/auth` reads and writes the tools' logins. |
| `src/providers`, `src/commands` | The views and the Command Palette |
| `src/webview` | Markup for the views; `webview/client` is what runs inside them |
| `src/shared` | Code used on both sides |

## License

[MIT](LICENSE). The bundled fonts are under the SIL Open Font License.

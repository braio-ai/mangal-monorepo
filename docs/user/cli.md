# CLI reference (`mangal`)

The `mangal` command runs and manages Mangal servers, background services, remote access, threads, workflows, and diagnostics. Run `mangal --help` or `mangal <command> --help` for full flags.

See [Install Mangal](./install.md#command-line) for installation (`curl -fsSL https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main/scripts/install.sh | sh`, `irm https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main/scripts/install.ps1 | iex`, or `npx @braio/mangal@latest`).

## Running and connecting

| Command                          | Description                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `mangal [path]` / `mangal start` | Start a foreground server and open the web app (optionally in a project directory).                                                  |
| `mangal serve`                   | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                         |
| `mangal app [path]`              | Open a directory as a project/thread in the running desktop app.                                                                     |
| `mangal up`                      | Interactive setup for remote access (Mangal Connect and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `mangal connect`                 | Manage Mangal Connect (`mangal connect`, `status`, `login`, `logout`, `link`, `unlink`).                                             |
| `mangal status`                  | Show how other devices can reach this host (`--json`).                                                                               |
| `mangal pair`                    | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                        |

## Background service and updates

| Command                               | Description                                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mangal service`                      | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `mangal update [version]`             | Update `mangal` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                |
| `mangal install` / `mangal uninstall` | Install or remove the `mangal` launcher and background service (keeps `~/.mangal/userdata`).                                                        |

## Threads, projects, and workflows

| Command           | Description                                                                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mangal thread`   | Script threads on the host (`start`, `send`, `show`, `list`; supports `--wait`, `--json`, `--worktree`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-mangal-thread). |
| `mangal project`  | Manage projects on the host (e.g. `mangal project add <path> --track <folder>`).                                                                                                                                  |
| `mangal workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                            |

## Environments, auth, themes, and policy

| Command              | Description                                                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mangal environment` | Link or manage peer environments (`mangal environment link <addr> --pairing-code <code> --access <mode>`, `--from <file>`).                                |
| `mangal auth`        | Manage pairing codes, sessions, and Mangal Connect device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`). |
| `mangal theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                        |
| `mangal policy`      | Validate, inspect, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`).                  |

## Diagnostics and maintenance

| Command                | Description                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| `mangal doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`).                                       |
| `mangal browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `mangal trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `mangal triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the Mangal triage playbook.                |
| `mangal feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |

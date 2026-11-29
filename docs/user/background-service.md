# Running Mangal in the background

Run Mangal as a background user service on Linux, macOS, or Windows so your host stays reachable without keeping a terminal open.

## Manage the service

Install the `mangal` CLI first ([Command line](./install.md#command-line)), then run these commands on the host machine:

| Task                                    | Command                                                           |
| --------------------------------------- | ----------------------------------------------------------------- |
| Set up access from other devices        | `mangal up`                                                       |
| Check how other devices reach it        | `mangal status`                                                   |
| Install and start (or repair)           | `mangal service install`                                          |
| Check status and log path               | `mangal service status`                                           |
| Update to a newer release               | `mangal update`                                                   |
| Restart                                 | `mangal service restart`                                          |
| Stop and remove from startup            | `mangal service uninstall`                                        |
| Remove service, launcher, and downloads | `mangal uninstall` (keeps `~/.mangal/userdata` and `service.env`) |

- Pairing codes are never written to logs; run `mangal pair` or `mangal up` on the host to connect a device.
- `mangal update` asks before restarting (pass `--yes` in scripts). Pin a version with `mangal update 0.0.42`, switch tracks with `--channel nightly`, or downgrade with `--allow-downgrade`.

## Local network access

New services bind to localhost only. Run `mangal up --lan` (sets `MANGAL_LAN=true` in `service.env`) to listen on LAN and Tailscale addresses for direct desktop/mobile connections, or `mangal up --no-lan` to disable it. Anyone on that network can reach the port (gated by pairing). `MANGAL_HOST` overrides `MANGAL_LAN`. Hosted `app-mangal.braio.ai` always uses Mangal Connect.

## Configure the service environment

Add `KEY=VALUE` entries to `service.env` in your Mangal home directory (`~/.mangal/service.env` by default). Values are literal (quote spaces or `#`; no shell expansion) and survive installs and updates.

```dotenv
MANGAL_PORT=3773
MANGAL_HOST=127.0.0.1
```

- `PATH`, `MANGAL_HOME`, `MANGAL_BOOT_SERVICE_UNIT`, and `MANGAL_SERVICE_LAUNCHER_CONTEXT` cannot be overridden here.
- Run `mangal service restart` after editing (and `chmod 600 ~/.mangal/service.env` if it holds secrets).

## Platform support

- **Linux**: Requires systemd user services with lingering enabled so Mangal starts at boot and survives logout.
- **macOS**: Starts at login, stops at logout. Keep the Mac logged in and awake for unattended access. If agents can't read Desktop/Documents/Downloads, grant Full Disk Access to the `mangal` path in `~/Library/LaunchAgents/ai.braio.mangal.service.plist`.
- **Windows**: Runs windowless via Task Scheduler (`mangal-<domain>-<user>`) while signed in and auto-restarts on exit. Lock the screen instead of signing out for unattended access.

> Note: Signing out of Mangal Connect does not stop or uninstall the background service.

## Keep the server responsive under memory pressure (Linux)

On Linux, agents run at lower priority than the server, but heavy memory use can still trigger the OOM killer. Run as your normal user:

```sh
mangal service protect
```

It previews system changes, asks for confirmation and `sudo`, and optionally protects Tailscale and SSH too. Run `mangal service restart` for OOM-killer protection to take effect, or `mangal service protect --undo` to remove it.

When the host is in trouble, the sidebar (or a pill at the bottom of the thread
list on mobile) says so: **Memory is slowing agents down** (this can happen before
memory runs out), **Almost out of disk space** (where Mangal keeps its data and
worktrees), or **Machine overloaded** (work waiting for a CPU or for the disk).
A machine that is merely busy shows nothing. With several machines in trouble,
one notice covers them all. On Linux the warning names the agents using the most
memory or CPU, and you can force stop one there to free the machine for the
rest. Their threads also show a warning icon in the thread list.

You can hide the notice until the problem clears, for an hour, or until tomorrow
(on mobile, swipe the pill away to hide it until the problem clears). Hiding
lasts only on that device, and a different problem always shows. A notice hidden
until the problem clears also shows again if the problem comes back later, or if
no device was connected to that machine for a while. The thread warning icons
stay. A machine running an older Mangal
Code can't tell when a problem clears, so there only the timed choices are
offered and a swipe hides the pill for an hour.

## Troubleshooting

Run `mangal service status` on the host to see the log path and health checks:

| Status                                 | Fix                                                                                                                                            |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `linger-disabled`                      | Run `sudo loginctl enable-linger "$(id -un)"` (or `ssh -t your-server '...'`), then retry setup as your normal user. Never run Mangal as root. |
| `linger-unavailable`                   | Check `loginctl show-user "$(id -un)" --property=Linger` and verify `systemd-logind`.                                                          |
| `user-manager-unavailable`             | Run `systemctl --user status` in a login session to verify systemd user support.                                                               |
| `service-disabled` / `service-stopped` | Check the log and `systemctl --user status mangal.service`, then run `mangal service install`.                                                 |
| `restart-pending`                      | Run `mangal service restart` to switch to the newly installed version.                                                                         |

For Mangal Connect issues, see [Mangal Connect troubleshooting](./mangal-connect-troubleshooting.md).

## Reclaim database space

Mangal automatically prunes old internal history while keeping conversations. Older databases that still hold freed space show a **Reclaim** button in **Settings → Maintenance** when at least 1 GiB is reclaimable (pauses the server/agents during repair).

For manually started servers (or CLI use), stop any hand-started server or desktop app and run:

```sh
mangal doctor          # Interactive repair (auto-stops/restarts a background service)
mangal doctor --dry-run
mangal doctor --fix    # Non-interactive recommended repairs
```

- Needs free disk space of ~2× active data size (in `TMPDIR`/`/var/tmp` and beside the database). Large databases can take over an hour.
- `mangal doctor` optionally offers to remove the legacy pre-0.1.0 `state.sqlite` backup only when all active projects and threads exist in the current database (`--fix` never deletes it automatically).

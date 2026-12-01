# Upstream sync

Mangal is an unofficial fork of [T3 Code](https://github.com/pingdotgg/t3code) (MIT). It is not affiliated with or endorsed by T3 Tools Inc.

The fork carries no upstream git history. Each upstream snapshot is rebranded by a script and committed on its own branch, so upstream fixes merge in with an ordinary `git merge`.

## Branches

- `upstream-mangal`: one commit per synced upstream snapshot, already rebranded. Never commit by hand here.
- `main`: Mangal. Starts from `upstream-mangal`, and our own changes go on top.

`fork/UPSTREAM_SHA` records the upstream commit of the last sync.

## Sync upstream

File a sync issue first. Then:

```sh
fork/sync-upstream.sh                       # latest upstream main
fork/sync-upstream.sh <sha>                 # or a specific tag / SHA
git switch -c chore/<issue>-upstream-sync origin/main
git merge upstream-mangal                   # resolve conflicts, then run checks
pnpm install && pnpm typecheck && pnpm test
```

Push the branch and open a PR whose body links the sync issue (`Closes #N`; `scripts/pr-rules` requires it). Add the `size-exception` label: a sync is always over the size limit. Merge it with a merge commit, never squash, so `upstream-mangal` stays an ancestor of `main` and the next sync merges only the new snapshot.

Both branches are renamed the same way, so conflicts only appear where Mangal and upstream changed the same lines.

## Rename rules

`fork/rebrand.mjs` is deterministic. Its rules are tested in `fork/rebrand.test.mjs` (`node --test fork/rebrand.test.mjs`).

| Upstream                                                                                         | Mangal                                                                                                                            |
| ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `T3 Code`, `T3Code`, `t3code`, `T3CODE_*`                                                        | `Mangal`, `mangal`, `MANGAL_*`                                                                                                    |
| `t3-code`, `t3_code` (MCP server id)                                                             | `mangal-code`, `mangal_code`                                                                                                      |
| `T3`, `t3` as a word or camelCase part (`hasT3Mcp`, `t3Home`, `T3_HOME`, `t3_queue`)             | `Mangal`, `mangal`, `MANGAL`                                                                                                      |
| `@t3tools/*`                                                                                     | `@mangal/*`                                                                                                                       |
| `com.t3tools.t3code`                                                                             | `ai.braio.mangal`                                                                                                                 |
| `t3.codes`, `app.t3.codes`, `nightly.app.t3.codes`, `t3coderelay.com`, `prod-a1.t3coderelay.com` | `mangal.braio.ai`, `app-mangal.braio.ai`, `nightly-app-mangal.braio.ai`, `relay-mangal.braio.ai`, `prod-a1-relay-mangal.braio.ai` |
| `pingdotgg/t3code`                                                                               | `braio-ai/mangal`                                                                                                                 |

Hosts stay one label under `braio.ai`, because Cloudflare covers only third-level names there. Subdomain labels join with `-`.

The company `T3 Tools, Inc.` becomes `Braio`, every mailbox on an upstream domain becomes `team@braio.ai`, and upstream's PostHog key becomes `phc_REPLACE_WITH_MANGAL_POSTHOG_KEY`. The `LICENSE` copyright notice stays as MIT requires. The GNOME extension UUID `snap-shot@…` is an identifier, not a mailbox, so it keeps its own name.

Upstream's Apple team `ARK85ZXQ4Z` becomes the developer's team `G292C8CN3X`. Upstream's Expo (EAS) project becomes the nil UUID, and its update URL becomes `https://mangal-updates.invalid`, so builds never talk to upstream's Expo project. Replace both once Mangal has its own Apple Developer Program team and EAS project.

The "T3" glyph path (wordmark components, widget mark, DMG backgrounds, `assets/prod/logo.svg`, Android drawable) becomes the Braio mark, fitted into the glyph's box. If upstream redraws the glyph, the script names the files where it no longer matches.

App icons are not part of the rename. Their Icon Composer sources in `assets/*/app-icon.icon` carry the Braio mark on `main`. After changing them, run `vp run icons:export` and `vp run icons:export:android`.

Outside tests, links to upstream issues, PRs and discussions become plain text: `[text](…/pull/N)` → `text`, and a bare link or `pingdotgg/t3code#N` → `upstream #N`. Tests keep their sample URLs (now `braio-ai/mangal`), because parsers use them as input.

The MCP server id keeps `-code` on purpose. Upstream's tools are named `t3_*`, so if the server were plain `mangal`, parsers would read the tool `mangal_queue` as server `mangal` plus tool `queue`.

`pingdotgg/t3code` becomes `braio-ai/mangal`, not `braio-ai/mangal-monorepo`, because the owner and the repo name are renamed separately. Release and issue links therefore point at `github.com/braio-ai/mangal`.

Left untouched on purpose:

- `LICENSE` files and `third-party-licenses/`, because MIT requires keeping the copyright notice.
- `.repos/`, which holds vendored third-party sources.
- Names compiled into binary files, for example the WASM import `t3_write_pty`. The script finds these by itself and prints them.
- T3 Chat integration names, `@t3dotgg`, `t3.gg`, AWS `t3.*` instance types, hashes, escaped `\t3`, and `-t3.N` versions of vendored tarballs.

If you change a rule, rerun the tests and do a sync, so that `upstream-mangal` is regenerated with the new rule.

## Translation keys

GT catalogs key each message by a hash of its English text, so a rebranded message gets a new key. After rebranding, `fork/rekey-i18n.mjs` regenerates each app's `en.json` from source and moves every locale translation to the new key of the same message. `pnpm i18n:check` should pass after every sync.

## Not imported from upstream

`fork/sync-upstream.sh` leaves these upstream paths out (`EXCLUDES`):

- `README.md`, `LICENSE`, `TRADEMARK.md`, `SECURITY.md`, `.github/SECURITY.md` and the upstream README art in `.github/readme/`.
- Upstream's public-contribution process: the contributor lists `.github/VOUCHED.td` and `.github/TRIAGE_EXEMPTIONS.td`, `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`, the workflows `issue-labels.yml`, `issue-vouch.yml`, `pr-vouch.yml`, `pr-size.yml`, `pr-limits.yml` and `stale-needs-more-info.yml`, the `.agents/skills/contribution-triage/` skill and `CONTRIBUTING.md`.

Mangal keeps its own versions of these on `main` (see [docs/process.md](../docs/process.md)). A copy that is already on `upstream-mangal` stays there unchanged, so merges never touch it.

## Contributing a fix back to T3 Code

Make the fix on `main`. Then apply the same change to a checkout of upstream, using the original `t3`/`T3 Code` names. The code structure is the same, so only the names differ. Once upstream merges it, the next sync brings the change back with no conflict.

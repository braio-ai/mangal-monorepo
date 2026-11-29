# Mangal

Mangal runs coding agents on your machine behind one interface: desktop, web, and phone. It works with Claude Code, Codex, Cursor, OpenCode, and other agents.

> **Unofficial fork.** Mangal is an unofficial fork based on the [T3 Code](https://github.com/pingdotgg/t3code) source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. The upstream source is MIT licensed; see [LICENSE](./LICENSE).

## Development

Requirements: Node `26.13.1` (pinned in `.node-version`, used automatically by `fnm`) and pnpm.

```bash
pnpm install
pnpm dev          # server + web
pnpm typecheck
pnpm lint
pnpm test
```

See the [development runbook](./docs/operations/00_development.md#first-checkout) and the [architecture overview](./docs/internals/01_architecture.md).

## Upstream sync

The fork carries no upstream git history. Each upstream snapshot is rebranded by a script and committed to the `upstream-mangal` branch, then merged into `main`. See [fork/README.md](./fork/README.md).

```bash
fork/sync-upstream.sh
git merge upstream-mangal
```

## License

MIT. See [LICENSE](./LICENSE). The original copyright notice of T3 Tools Inc. is kept as the license requires.

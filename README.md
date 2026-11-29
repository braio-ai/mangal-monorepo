# Mangal

Mangal runs coding agents on your machine behind one interface: desktop, web, and phone. It works with Claude Code, Codex, Cursor, OpenCode, and other agents.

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

## License

MIT. See [LICENSE](./LICENSE).

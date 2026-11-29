# Upstream

Mangal is an unofficial fork based on the [T3 Code](https://github.com/pingdotgg/t3code) source code. It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.

T3 Code is MIT licensed. [LICENSE](./LICENSE) keeps its copyright notice next to ours, as the MIT license requires.

## Sync

The fork carries no upstream git history. Each upstream snapshot is rebranded by a script and committed to the `upstream-mangal` branch, then merged into `main`. See [fork/README.md](./fork/README.md).

```bash
fork/sync-upstream.sh
git merge upstream-mangal
```

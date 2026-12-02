#!/usr/bin/env bash
# Import an upstream T3 Code snapshot (no history), rebrand it, and commit it to
# the `upstream-mangal` branch. Then merge that branch into main.
#
#   fork/sync-upstream.sh [ref]      # ref: branch, tag or SHA (default: main)
#   fork/sync-upstream.sh --copy <src> <dst>   # only the copy step (tests)
#   fork/sync-upstream.sh --fmt-rust <dir>     # only the Rust format step
#
# upstream-mangal holds only rebranded upstream snapshots, one commit per sync.
# Never commit Mangal changes there: main owns those.
set -euo pipefail

UPSTREAM_URL="https://github.com/pingdotgg/t3code.git"
BRANCH="upstream-mangal"

# Upstream paths we never import. Mangal owns its own versions of these on main.
EXCLUDES=(
  .git
  README.md
  LICENSE
  .github/VOUCHED.td
  .github/TRIAGE_EXEMPTIONS.td
  .github/readme/
  TRADEMARK.md
  SECURITY.md
  .github/SECURITY.md
  fork/
  # Upstream's public-contribution process; Mangal's own process replaces it.
  .github/ISSUE_TEMPLATE/
  .github/pull_request_template.md
  .github/workflows/issue-labels.yml
  .github/workflows/issue-vouch.yml
  .github/workflows/pr-vouch.yml
  .github/workflows/pr-size.yml
  .github/workflows/pr-limits.yml
  .github/workflows/stale-needs-more-info.yml
  .agents/skills/contribution-triage/
  CONTRIBUTING.md
)
rsync_excludes=()
for e in "${EXCLUDES[@]}"; do rsync_excludes+=(--exclude "/$e"); done

# Excluded paths already on upstream-mangal stay there unchanged (no --delete-excluded).
copy_upstream() { rsync -a --delete "${rsync_excludes[@]}" "$1/" "$2/"; }
# vp fmt skips Rust, and renamed strings can push a line past rustfmt's width (CI checks it).
fmt_rust() {
  for manifest in "$1"/native/*/Cargo.toml; do
    cargo fmt --manifest-path "$manifest"
  done
}

if [ "${1:-}" = --copy ]; then
  copy_upstream "$2" "$3"
  exit 0
fi
if [ "${1:-}" = --fmt-rust ]; then
  fmt_rust "$2"
  exit 0
fi
REF="${1:-main}"

repo="$(git rev-parse --show-toplevel)"
cd "$repo"
tmp="$(mktemp -d)"
wt="$tmp/worktree"
cleanup() {
  git worktree remove --force "$wt" 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT

echo "fetching $UPSTREAM_URL@$REF (depth 1)"
git init -q "$tmp/src"
git -C "$tmp/src" fetch -q --depth 1 "$UPSTREAM_URL" "$REF"
git -C "$tmp/src" checkout -q FETCH_HEAD
sha="$(git -C "$tmp/src" rev-parse HEAD)"

if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
  git worktree add -q "$wt" "$BRANCH"
else
  git worktree add -q --orphan -b "$BRANCH" "$wt"
fi

copy_upstream "$tmp/src" "$wt"

node "$repo/fork/rebrand.mjs" "$wt"
mkdir -p "$wt/fork"
echo "$sha" > "$wt/fork/UPSTREAM_SHA"
# Rebranding changes patch files and package names; refresh only the lockfile hashes/order.
(cd "$wt" && pnpm install --lockfile-only --ignore-scripts >/dev/null)
# Rebranded messages get new GT hash keys; move translations to them (needs gt installed).
(cd "$wt" && pnpm install --frozen-lockfile --ignore-scripts --prefer-offline >/dev/null)
node "$repo/fork/rekey-i18n.mjs" "$wt"
# "Mangal" is longer than "T3", so some renamed lines need rewrapping; use the repo's formatter.
(cd "$wt" && pnpm exec vp fmt >/dev/null)
fmt_rust "$wt"

git -C "$wt" add -A
if git -C "$wt" diff --cached --quiet; then
  echo "no changes: $BRANCH already at upstream $sha"
  exit 0
fi
# Vendor snapshot: skip upstream's pre-commit hook (it lints/knips the whole staged tree).
git -C "$wt" commit -q --no-verify -m "upstream: pingdotgg/t3code@${sha:0:12} (rebranded)"
echo
echo "committed upstream $sha to $BRANCH"
if git merge-base HEAD "$BRANCH" >/dev/null 2>&1; then
  echo "next: git merge $BRANCH"
else
  echo "first import, next: git merge --allow-unrelated-histories $BRANCH"
fi

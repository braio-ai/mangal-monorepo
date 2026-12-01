---
name: ship-pr
description: Prepare and open the pull request for the current issue. Use when the work is finished.
disable-model-invocation: true
argument-hint: "[issue-number]"
allowed-tools: Bash(git status *) Bash(git log *) Bash(git diff *)
---

## Current state

!`git status --short`
!`git log --oneline -10`

## Config

Read `scripts/config.env` for `BASE_BRANCH` [`main`]. The full check is `vp run check:changed`.
Below, `<base>` is `origin/$BASE_BRANCH`. The issue number is `$ARGUMENTS`; without one, ask for it.
`origin` is not always GitHub: check `git remote get-url origin` before the first forge command and use that forge's CLI.

## Steps

1. `git fetch origin "$BASE_BRANCH"`, then `git rebase <base>`. Conflicts outside your expected file scope: stop and
   report.
2. Run the full check. If it fails, fix and run it again, at most 2 more times, then report.
3. Run the code-reviewer subagent once on `git diff <base>...HEAD`; fix P0/P1 findings.
4. If the diff is over 400 changed lines or 10 files (lockfiles, generated code and snapshots excluded), stop and
   propose how to split it into smaller PRs.
5. If the issue has the label `risk`, add `risk` to the PR.
6. Push your branch: `git push origin HEAD` (after a rebase: `git push --force-with-lease origin HEAD`).
7. `gh pr create --base "$BASE_BRANCH"`. Title: a Conventional Commit title. Body: `.github/pull_request_template.md`
   filled in: `Closes #<issue>` (or `No issue: XS`), the problem, what changed, each acceptance criterion with evidence
   (`docs/internals/15_testing.md` and `docs/process.md` → "Proof of a fix"), what was not checked, the agent and
   model, the check summary, files outside the expected scope and why.
8. Stop there. Never merge or approve the PR: a person merges it.

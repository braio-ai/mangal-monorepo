# Contributing

Work goes from an issue to a branch to a pull request into `main`. The repository owner approves and merges.
The numbers and names are in [docs/process.md](docs/process.md).

## Issues

- File a bug, a task, a feature or an epic through the forms; blank issues are off.
- Search open and closed issues first. One issue is one problem.
- The same bug is already filed: add your environment and evidence there as a comment. Do not open a second issue.
- Never put secrets, tokens or home folder paths into an issue.

## Branches

- Work in your own branch or worktree. Nobody commits or pushes to `main`.
- Any branch name but `main` works, the Mangal app's own names included. CI checks the PR body, not the branch name.

## Pull requests

- One problem per PR, with everything that problem needs: code, tests, docs. Cleanup and a second fix go in their own PRs.
- Title: a Conventional Commit in plain language, for example `fix(web): new threads no longer freeze the list`.
- Body: [the PR template](.github/pull_request_template.md) with every section filled in.
- Link the issue with `Closes #N`. A small obvious fix needs no issue: write `No issue: XS` and say why.
- Keep within the size limits of "Limits" in `docs/process.md`.

## Proof

- Show that it works, the way "Proof of a fix" in `docs/process.md` and [15_testing.md](docs/internals/15_testing.md) say. "Tests pass" alone is not evidence.
- A UI change needs before and after screenshots, uploaded to the PR and never committed.
- Say what you could not check.

## Agents

- A PR written by an agent is welcome on the same terms. Name the agent and the model in "Agent notes".
- You answer for the PR as for your own work.
- Agents follow `AGENTS.md` and the skills `/issue-intake`, `/bug-intake` and `/ship-pr`.

## Review

- A PR that breaks one of these rules gets a comment that names the rule. Fix it, then comment or push, and it is looked at again.
- Following the rules does not promise a review or a merge.

## Setup

See the [development runbook](docs/operations/00_development.md#first-checkout).

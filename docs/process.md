# Process reference

The one place for the numbers and names of the issue and agent process. Everything else links here.

## Sizes (intake scores them; the owner overrules by editing the `Size` section of the issue)

| Factor                                     | 0    | 1    | 2              | 3            |
| ------------------------------------------ | ---- | ---- | -------------- | ------------ |
| Files expected to change                   | 1-2  | 3-5  | 6-15           | >15          |
| Domains / modules                          | 1    | —    | 2              | 3+           |
| Unknowns                                   | none | 1    | 2-3            | many         |
| Risk (auth, money, migrations, public API) | none | low  | medium         | high         |
| Reversibility                              | easy | flag | data migration | irreversible |
| External dependencies                      | none | —    | 1              | 2+           |

XS 0-2 · S 3-5 · M 6-8 · L 9-12 · XL 13+. Risk or Reversibility = 3 → at least L, and a `Decision` sub-issue before any code.
Only XS and S go to an agent directly. M = feature issue with 2-5 sub-issues. L/XL = epic whose plan lives in the epic issue.

## Limits

- Sub-issue: XS or S, one goal, <=5 source files changed (tests not counted), one check command, one session, <=2 CI fix rounds then a human.
- PR: closes one sub-issue; target <=200 changed lines, hard limit 400; <=10 files; tests in the same PR.
  Not counted: lockfiles, generated code, snapshots. The label `size-exception` is added only by a reviewer.
- Issue text: task <=30 lines, bug <=40, feature or epic <=80. Count the lines the author wrote; the form's "###" headings, its checkboxes and empty lines do not count, nor the sections intake adds (validation block, intake result, task sections of a bug).
- `AGENTS.md` <=180 lines; `CLAUDE.md` <=40 after the import. `scripts/validate` checks both.
- Learning: the same mistake twice → a line in `AGENTS.md` or the internal doc of the area, a lint or a test, the same day.

## Issues: one mechanism per axis

| What                                | Mechanism                                                           |
| ----------------------------------- | ------------------------------------------------------------------- |
| Kind (epic, feature, bug, task)     | Issue type                                                          |
| Hierarchy (epic → features → tasks) | Sub-issues                                                          |
| Area                                | `area:<name>` labels                                                |
| Priority                            | `P0`–`P3` labels; the forms preselect `P2`, a person changes it     |
| Status (Todo, In progress, Done)    | Status field on the project board                                   |
| Release or batch                    | Milestone, only for a batch that can close                          |
| Owner                               | Assignee                                                            |
| Dependencies                        | "Blocked by" links                                                  |
| Hard-to-reverse decision            | Issue type `Decision`: a sub-issue that blocks the issue it decides |

Each fact lives in one place: no type, status, size, version or "blocked" labels.

## Types and sizes

| Size  | Shape                                                              | Type                                                    |
| ----- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| XS, S | One sub-issue, one session, one PR. Only these go to an agent.     | `Task` (also chores, docs, refactors), `Bug`, `Feature` |
| M     | A parent feature with 2-5 sub-issues, filed before any code        | `Feature`                                               |
| L, XL | An epic whose plan lives in the issue; its children are sub-issues | `Epic`                                                  |

The type says what kind of work it is; the size lives in the `Size` field.
Only XS and S issues go to an agent; the owner decides which one to start.

## Labels

- The lists live in `scripts/labels` (process labels) and `scripts/areas` (this project's areas). `scripts/github-setup --apply` creates them.
- To add an area: add a line to `scripts/areas` and the same name to the Area(s) list between `# BEGIN areas` and `# END areas` in every form under `.github/ISSUE_TEMPLATE/`, then open a PR. `scripts/validate` fails when the forms differ from `scripts/areas`.
- A person sets `needs-info` (the reporter must answer) and `needs-discovery` (research before sizing). Intake sets `bug:reproduced` and `bug:needs-info`. Only a reviewer sets `size-exception`. `risk` goes on a PR that touches auth, guest links, MCP, the relay, wire contracts or migrations: its author adds it, and `/ship-pr` copies it from the issue.
- Bugs that wait for `/bug-intake`: `gh issue list --search 'type:Bug -label:bug:reproduced -label:bug:needs-info'` (it needs the `Bug` issue type, which the form sets).
- The `stale-needs-info` workflow closes an issue that has carried `needs-info` or `bug:needs-info` for 7 days with no activity; any activity on the issue removes the label.
- The `issue-labels` workflow sets the Priority and Area(s) answers of a new issue as labels, then removes those two sections from the body (unless someone edited the body first). An issue created by another workflow with `GITHUB_TOKEN` does not start it: that workflow passes `--label` itself.

## Issue body

Every issue carries the plain-language outcome, written for someone who does not read code:

```
<!-- plain-language-outcome -->
**What will change:** <one or two sentences>
**Outcome:** <the state afterwards, seen from outside the code>
```

Sections, each a `### <name>` heading, in this order (the forms write them; Priority and Area(s) leave the body once they are labels):

- Feature, task: Before filing, Priority, Plain-language outcome, Problem, Proposed change, Acceptance criteria, Out of scope, Expected file scope, Area(s), Size, Parent.
- Bug: Before filing, Priority, Plain-language outcome, Steps to reproduce, Expected behavior, Actual behavior, Impact, Area(s), Version or commit, Environment, Evidence / logs, Screenshots, recordings or files, Workaround, Parent. After reproduction, bug intake adds `## Intake result` (`Status: REPRODUCED | NOT_REPRODUCED | PARTIAL · Failing test: <branch/path> · Suspect: <file:line, commits>`, then `Diagnosis:`, `Related issues:`, `Missing information:` and `Filed by: <agent> (<model>)`) and the sections Acceptance criteria, Out of scope, Expected file scope, Size.
- Epic: Before filing, Priority, Plain-language outcome, Problem and goal, Children and order, Acceptance criteria, Out of scope, Risks and open questions, Area(s), Size.

## Validation block

Before work starts, intake (`/issue-intake`, `/bug-intake`) checks the issue against `main` and writes this block at the top of the body:

```
<!-- VALIDATION_START -->
Disposition: READY | READY_NARROWED | VALIDATE_DECISION | BACKLOG_GATED | SUPERSEDED_OR_DONE
Checked: <date>, main <sha>, linked PRs and Decision issues. Scope: <the narrowed scope, for READY_NARROWED>
<!-- VALIDATION_END -->
```

`READY` and `READY_NARROWED`: the issue may go to work. `VALIDATE_DECISION`, `BACKLOG_GATED` and `SUPERSEDED_OR_DONE`: it may not; the block says why.

## Filing from the command line

- `gh issue create --type <Task|Bug|Feature|Epic> --label "area:<a>,P2" --body-file <f>`; a child: add `--parent <N>`; a dependency: `gh issue edit <N> --add-blocked-by <M>`.
- A hard-to-reverse decision: `gh issue create --type Decision --parent <N> --body-file <f>`, then `gh issue edit <N> --add-blocked-by <D>`.
- No form runs there, so the body carries the plain-language outcome block and the `###` sections itself, without `Before filing` (the form's checkboxes).

## Branches and worktrees

- Any branch name except `main` and `master`, the Mangal app's own branch names included. `scripts/pre-push` refuses a push to those two; CI checks the PR body, not the branch name.
- One task = one branch = one worktree. Never commit to `main`, not even in the main checkout.
- Put worktrees next to the checkout, as `AGENTS.md` says, and remove them after the merge.
- Force-push: only `--force-with-lease` on your own branch. Never to `main` or `master`.

## Review and merge

- `main` takes changes only through a PR: the ruleset blocks direct pushes, force-pushes and deletion.
- Every PR: the checks `pr-size`, `pr-rules` and `Check` (the gate job of `ci.yml`), and one approval from a code owner (`.github/CODEOWNERS`).
- The approver is never the person who directed the agent that wrote the PR. Exception: the repository owner merges their own PR
  through the admin bypass, which works only on a PR. `scripts/github-setup --apply` sets this up.
- A private repository on GitHub Free gets no ruleset (GitHub sells rulesets for private repositories); there only the pre-push hook guards `main`.
- Bots never approve. Check each finding of a review bot against the code: fix the real ones, dismiss a false one with a written reason.
- Ordinary PRs are squashed. PR title = Conventional Commit. PR body has `Closes #N` (XS without an issue: `No issue: XS`).
- The upstream sync PR links its sync issue, carries `size-exception` and is merged with a merge commit, never squashed (see [fork/README.md](../fork/README.md)).
- A branch must be up to date with `main` before merging ("Update branch", then wait for CI).

## Who did what

- An issue filed or checked by an agent ends with `Filed by: <agent> (<model>)`: the last line of a new issue, a line of `## Intake result` on a bug.
- A PR names the tool, the model and the session in "Agent notes". The person who directed the agent is the PR author and answers for it.
- Commits need no agent trailer: the PR is the record. A trailer the tool adds on its own (`Co-Authored-By`) may stay.
- The person responsible for an issue is its assignee; the people who must approve a path are in `.github/CODEOWNERS`.

## Proof of a fix

- Follow [15_testing.md](./internals/15_testing.md): what to test, bug-fix proof, and what not to test.
- Logic, data, state or protocol bug: first a test that fails on `main` for that reason, then the fix. Put it in an existing test file and case where one fits.
- Purely visual bug (spacing, colour, alignment, a layout shift): before and after screenshots, and no UI test.
- A fix with no visible surface (server only): the test plus a short transcript of the run.
- "Tests pass" alone is not evidence: name the test or command and what you saw. Say what you could not check.
- UI evidence is uploaded to the PR, never committed. In review, do not ask for a test when screenshots already show a visual fix.
- No secrets, tokens or home folder paths in an issue, a PR or a log you paste.

## Checks

- `bash scripts/validate`: the issue forms against `scripts/areas`, and the sizes of `AGENTS.md` and `CLAUDE.md`. CI runs it in `pr-rules`.
- `vp run check:changed`: the full check before you push.
- `scripts/doctor`: once per clone, after `vp i`. It checks the tools the process needs.

## Template version

This process comes from the `template/` folder of `braio-ai/mangal-repo-template` at commit `65b3820` (`v1.2.0` plus two fixes).

- Verbatim: `scripts/issue-labels`, `scripts/issue-body-strip`, `scripts/pr-rules`, `scripts/pre-push`, `scripts/doctor`, `.githooks/pre-push`, `.github/workflows/issue-labels.yml`, `.github/workflows/stale-needs-info.yml`, `.github/ISSUE_TEMPLATE/{task,feature,epic}.yml` (with this project's areas), `scripts/labels` (without `needs-adr`), `scripts/config.env` (`BRANCH_NAMES="project"`).
- Adapted: `scripts/areas`, `scripts/validate`, `scripts/github-setup`, `.github/ISSUE_TEMPLATE/bug.yml`, `.github/ISSUE_TEMPLATE/config.yml`, `.github/workflows/pr-size.yml`, `.github/CODEOWNERS`, `.github/pull_request_template.md`, `.agents/skills/{issue-intake,bug-intake,ship-pr}`, `.claude/agents/{explorer,code-reviewer}.md`, `CONTRIBUTING.md`, this file.
- Not adopted: ADRs, `docs/plans/`, `docs/rules/`, `scripts/knowledge-index`, `.claude/settings.json` and `.claude/hooks/`.

To update from a new template tag:

1. In a checkout of the template, run `git diff 65b3820 <new tag> -- template/`.
2. Apply each change to the files listed above: copy verbatim files again, merge adapted ones by hand.
3. Run `bash scripts/validate` and `vp run check:changed`, then record the new tag or commit here.

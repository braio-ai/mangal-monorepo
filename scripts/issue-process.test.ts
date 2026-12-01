// @effect-diagnostics nodeBuiltinImport:off - Runs the Bash process scripts on a temporary copy of the repository files.
import * as HostProcess from "@mangal/shared/HostProcess";
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeFSP from "node:fs/promises";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";

const repoRoot = NodePath.resolve(import.meta.dirname, "..");
const copied = [
  "scripts/areas",
  "scripts/labels",
  "scripts/config.env",
  "scripts/validate",
  "scripts/issue-labels",
  "scripts/issue-body-strip",
  "scripts/pr-rules",
  "scripts/pre-push",
  ".github/ISSUE_TEMPLATE",
  ".github/pull_request_template.md",
  "AGENTS.md",
  "CLAUDE.md",
];

describe.skipIf(HostProcess.Platform.defaultValue() === "win32")("issue process scripts", () => {
  let root = "";

  beforeEach(async () => {
    root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "mangal-issue-process-"));
    for (const path of copied) {
      const source = NodePath.join(repoRoot, path);
      if (NodeFS.existsSync(source)) {
        await NodeFSP.cp(source, NodePath.join(root, path), { recursive: true });
      }
    }
    NodeChildProcess.spawnSync("git", ["init", "-q"], { cwd: root });
  });

  afterEach(async () => {
    await NodeFSP.rm(root, { recursive: true, force: true });
  });

  const run = (script: string, args: string[] = [], env: Record<string, string> = {}, input = "") =>
    NodeChildProcess.spawnSync("bash", [script, ...args], {
      cwd: root,
      env: { ...process.env, ...env },
      input,
      encoding: "utf8",
    });

  it("validate passes, and fails when a form's areas differ", async () => {
    expect(run("scripts/validate").status).toBe(0);

    const form = NodePath.join(root, ".github/ISSUE_TEMPLATE/bug.yml");
    const text = await NodeFSP.readFile(form, "utf8");
    const changed = text.replace(/^ *- (?:"server"|server)\n/m, "");
    expect(changed).not.toBe(text);
    await NodeFSP.writeFile(form, changed);

    const result = run("scripts/validate");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("bug.yml");
  });

  it("form answers become labels", () => {
    const body = [
      "### Problem",
      "",
      "Something broke.",
      "",
      "### Priority",
      "",
      "P1 (this cycle)",
      "",
      "### Area(s)",
      "",
      "server, fork, nope",
      "",
      "### Notes",
      "",
      "Keep me.",
    ].join("\n");

    const labels = run("scripts/issue-labels", [], { BODY: body });
    expect(labels.status).toBe(0);
    expect(
      labels.stdout
        .trim()
        .split("\n")
        .map((line) => line.split("|")[0]),
    ).toEqual(["P1", "area:server", "area:fork"]);

    const stripped = run("scripts/issue-body-strip", ["Priority", "Area(s)"], { BODY: body });
    expect(stripped.stdout).not.toContain("### Priority");
    expect(stripped.stdout).not.toContain("### Area(s)");
    expect(stripped.stdout).toContain("Something broke.");
    expect(stripped.stdout).toContain("Keep me.");
  });

  it("any branch but main may be pushed", () => {
    const linked = "Closes #1\n\nFull check summary: vp run check:changed passed\n";
    const unlinked = "Full check summary: vp run check:changed passed\n";
    expect(run("scripts/pr-rules", [], { BRANCH: "mangal/3f9a2c1b", BODY: linked }).status).toBe(0);
    expect(run("scripts/pr-rules", [], { BRANCH: "mangal/3f9a2c1b", BODY: unlinked }).status).toBe(
      1,
    );

    const local = "1111111111111111111111111111111111111111";
    const remote = "2222222222222222222222222222222222222222";
    const push = (branch: string) =>
      run(
        "scripts/pre-push",
        ["origin", "x"],
        {},
        `refs/heads/${branch} ${local} refs/heads/${branch} ${remote}\n`,
      ).status;
    expect(push("chore/1-x")).toBe(0);
    expect(push("main")).toBe(1);
  });
});

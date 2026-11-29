import { describe, expect, it } from "vite-plus/test";

import {
  MANGAL_MCP_TOOL_NAMES,
  resolveMangalMcpSummaryAction,
  resolveMangalMcpToolDefinition,
  resolveMangalMcpToolPresentation,
} from "./mangalMcpToolPresentation.ts";

describe("resolveMangalMcpToolPresentation", () => {
  it("recognizes every Mangal tool across provider prefixes and completion suffixes", () => {
    for (const tool of MANGAL_MCP_TOOL_NAMES) {
      const presentation = resolveMangalMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__mangal-code__",
        "mcp__mangal_code__",
        "mcp__mangal__",
        "Mangal-code.",
        "mangal.",
        "mangal-code-direct.",
        "mcp__mangal_code_direct__",
        "mangal_code/",
        "mangal:",
        "mcp_mangal-code_",
        "Mangal ",
        "mangal-code · ",
      ]) {
        expect(resolveMangalMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveMangalMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });

  it("matches OpenCode 2's per-thread server names, whose thread ids hold underscores", () => {
    expect(
      resolveMangalMcpToolPresentation("mangal-code-thread_opencode2-adapter_delegate_task")
        ?.displayName,
    ).toBe("Delegate a child task");
    expect(
      resolveMangalMcpToolPresentation("mangal-code-thread_opencode2-adapter_not_a_tool"),
    ).toBeNull();
  });
});

describe("resolveMangalMcpToolDefinition", () => {
  it("labels an action tool call as the action it ran", () => {
    expect(
      resolveMangalMcpToolDefinition("mcp__mangal-code__preview_act", { action: "type" })?.labels,
    ).toEqual(resolveMangalMcpToolDefinition("preview_type")?.labels);
    expect(
      resolveMangalMcpToolDefinition("mangal_thread_transfer", { action: "fork" })?.displayName,
    ).toBe(resolveMangalMcpToolDefinition("mangal_thread_fork")?.displayName);
    expect(resolveMangalMcpToolDefinition("preview_act", { action: "unknown" })?.labels[2]).toBe(
      "Used",
    );
  });
});

describe("resolveMangalMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(
      resolveMangalMcpSummaryAction("mcp__mangal-code__mangal_queue", { action: "list" }),
    ).toBe("queue-list");
    expect(resolveMangalMcpSummaryAction("mangal_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveMangalMcpSummaryAction("mangal_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveMangalMcpSummaryAction("mangal_thread_configure", {})).toBe(
      "thread-configuration",
    );
    expect(resolveMangalMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveMangalMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});

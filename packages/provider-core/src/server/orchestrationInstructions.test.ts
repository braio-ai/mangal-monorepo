import { assert, describe, it } from "@effect/vitest";

import {
  MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS,
  MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH,
  MANGAL_CODE_ORCHESTRATION_INSTRUCTIONS,
  mangalAcpPromptWithInstructions,
  mangalOrchestrationPrompt,
  mangalOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";

describe("Mangal device instructions", () => {
  it("route device work through device_open and give Claude the line that loads the tools", () => {
    for (const intent of ["`device_list`", "`device_open`", "`agent-device`", "ssh", "`hostId`"]) {
      assert.include(MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS, intent);
    }
    assert.notInclude(MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS, "ToolSearch");
    const loadLine =
      " Load them with ToolSearch `select:mcp__mangal-code__device_list,mcp__mangal-code__device_open,mcp__mangal-code__device_screenshot,mcp__mangal-code__device_close`.";
    assert.include(MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH, loadLine);
    assert.equal(
      MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH.replace(loadLine, ""),
      MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS,
    );
  });

  it("open the app before the returned command's snapshots, screenshots and input", () => {
    assert.include(
      MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS,
      "its snapshots, screenshots and input need `open <app>` first,",
    );
  });

  it("keep the failure rule from taking over or closing a session another thread holds", () => {
    // agent-device's DEVICE_IN_USE advice is to rerun with the owner's --session or close it first.
    assert.include(
      MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS,
      "follow its advice once, but never reuse or close another session unless the user explicitly asked; if it still fails,",
    );
  });

  it("reach OpenCode and Cursor only when the session holds device access", () => {
    assert.include(
      mangalOrchestrationSystemPrompt(true, true),
      MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS,
    );
    assert.notInclude(mangalOrchestrationSystemPrompt(true, false), "## Mangal devices");
    assert.isUndefined(mangalOrchestrationSystemPrompt(false, true));

    const firstRun = (hasDeviceTools: boolean) =>
      mangalOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasMangalMcp: true,
        hasDeviceTools,
        orchestrationDelivered: false,
        deviceInstructionsDelivered: false,
      });
    assert.include(firstRun(true), MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(firstRun(false), "## Mangal devices");

    const laterRun = (deviceInstructionsDelivered: boolean) =>
      mangalOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasMangalMcp: true,
        hasDeviceTools: true,
        orchestrationDelivered: true,
        deviceInstructionsDelivered,
      });
    assert.include(laterRun(false), MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(laterRun(false), MANGAL_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(laterRun(true), "Check the login screen.");

    // A provider's own guidance reaches a conversation that already had the rest.
    const providerRun = (providerInstructionsDelivered: boolean) =>
      mangalOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasMangalMcp: true,
        hasDeviceTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), MANGAL_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = {
      interactionMode: "default",
      hasMangalMcp: true,
      hasDeviceTools: false,
    } as const;
    const withDevices = mangalAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    assert.include(withDevices, MANGAL_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      mangalAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(
      mangalAcpPromptWithInstructions({ prompt: "Hi.", state }),
      "## Mangal devices",
    );
    const withProxy = mangalAcpPromptWithInstructions({
      prompt: "Render a chart.",
      state: { ...state, toolExposure: "deferred-proxy" },
    });
    assert.include(withProxy, "including `delegate_task`");
    assert.include(withProxy, "tool_call({ name, arguments })");
    assert.notInclude(mangalAcpPromptWithInstructions({ prompt: "Hi.", state }), "tool_call(");
  });
});

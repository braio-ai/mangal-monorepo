import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import { parseMangalProjectFile, MangalProjectFileFromJson } from "./mangalProjectFile.ts";

const decodeJson = Schema.decodeUnknownSync(MangalProjectFileFromJson);

describe("MangalProjectFileFromJson", () => {
  it("decodes lenient JSONC with comments and trailing commas", () => {
    const decoded = decodeJson(`{
      // team scripts
      "iconPath": "assets/logo.svg",
      "scripts": [
        { "name": "Dev", "command": "pnpm dev", "stopOnSettle": true, },
      ],
    }`);

    expect(decoded.iconPath).toBe("assets/logo.svg");
    expect(decoded.scripts?.[0]).toEqual({ name: "Dev", command: "pnpm dev", stopOnSettle: true });
  });
});

describe("parseMangalProjectFile", () => {
  it("reads project defaults from JSONC with a URL in a block comment", () => {
    expect(
      parseMangalProjectFile(`{
        /* See https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main/packages/shared/schema/mangal.json */
        "defaultThreadEnvMode": "worktree"
      }`),
    ).toEqual({ defaultThreadEnvMode: "worktree" });
  });
});

// node --test fork/rebrand.test.mjs
import * as NodeAssert from "node:assert/strict";
import * as NodeTest from "node:test";
import { rebrandText } from "./rebrand.mjs";

const cases = [
  ["T3 Code desktop", "Mangal desktop"],
  ["@t3tools/contracts", "@mangal/contracts"],
  ["com.t3tools.t3code.dev", "ai.braio.mangal.dev"],
  ["https://app.t3.codes/x", "https://app-mangal.braio.ai/x"],
  ["github.com/pingdotgg/t3code.git", "github.com/braio-ai/mangal.git"],
  [
    "/^(?:mcp[-_]{1,2})?t3[-_ ]?code(?:__|[-_.:/ ])/i t3[-_]code[-_]direct",
    "/^(?:mcp[-_]{1,2})?mangal(?:[-_]code|(?=__|[.:/ ]|$))(?:__|[-_.:/ ])/i mangal[-_]code[-_]direct",
  ],
  ["/^https:\\/\\/preview\\.t3\\.codes\\//", "/^https:\\/\\/preview-mangal\\.braio\\.ai\\//"],
  ["  T3   Code ", "  Mangal "],
  ["t3 code", "mangal"],
  ["T3CODE_HOME T3_HOME HAS_T3", "MANGAL_HOME MANGAL_HOME HAS_MANGAL"],
  [
    "t3code-dev t3-code t3_code_instructions T3_CODE_DARK",
    "mangal-dev mangal-code mangal_code_instructions MANGAL_CODE_DARK",
  ],
  ["T3Code T3ReviewDiffView hasT3Mcp allT3", "Mangal MangalReviewDiffView hasMangalMcp allMangal"],
  [
    "~/.t3/t3.json t3Home t3_thread_read mcp__t3-code__t3_queue",
    "~/.mangal/mangal.json mangalHome mangal_thread_read mcp__mangal-code__mangal_queue",
  ],
  [
    "t3highlights t3coderelay expo.modules.t3agentnotifications",
    "mangalhighlights mangalrelay expo.modules.mangalagentnotifications",
  ],
  [
    "const t3 = resolveT3ToolName(name, t3Tools)",
    "const mangal = resolveMangalToolName(name, mangalTools)",
  ],
  ["t3tools/t3code T3Tools/T3Code", "mangal/mangal Mangal/Mangal"],
  ["\\x1b[36mt3code %20t3code \\u0000T3 Code", "\\x1b[36mmangal %20mangal \\u0000Mangal"],
  ["`${source}\\nt3McpExtension(pi)`", "`${source}\\nmangalMcpExtension(pi)`"],
  [
    "pingdotgg/t3code PingDotGG/T3Code Pingdotgg/T3code",
    "braio-ai/mangal Braio-AI/Mangal Braio-ai/Mangal",
  ],
  [
    "#the-tunnel-works-but-t3-code-does-not-answer t3-code-concepts/ t3-code-direct t3-code-thread_x",
    "#the-tunnel-works-but-mangal-does-not-answer mangal-concepts/ mangal-code-direct mangal-code-thread_x",
  ],
  [
    "https://prod-a1.t3coderelay.com/mcp /^prod-[a-z0-9]+\\.t3coderelay\\.com$/ https://t3tools.com",
    "https://prod-a1-relay-mangal.braio.ai/mcp /^prod-[a-z0-9]+-relay-mangal\\.braio\\.ai$/ https://braio.ai",
  ],
  ["urn%3At3%3Aparams urn:t3:params", "urn%3Amangal%3Aparams urn:mangal:params"],
  [
    "https://CLERK.T3.CODES./v1 com\\.t3tools\\.t3code\\.webauthn name=T3%20Code",
    "https://CLERK-MANGAL.BRAIO.AI./v1 ai\\.braio\\.mangal\\.webauthn name=Mangal",
  ],
  [
    "com.t3tools.T3Code.png com.t3tools.t3code.png client_label=T3+Code+Mobile",
    "ai.braio.Mangal.png ai.braio.mangal.png client_label=Mangal+Mobile",
  ],
  ["the-host-runs-an-older-t3-code", "the-host-runs-an-older-mangal"],
  [
    "t3-code-delegate_task t3-code-c26f2f1f Run mcp_t3-code_delegate_task t3-code-lime-320.webp",
    "mangal-code-delegate_task mangal-code-c26f2f1f Run mcp_mangal-code_delegate_task mangal-lime-320.webp",
  ],
  // must stay
  ["Apples green\\t3\\tAfter https://t3.gg/blog", null],
  ["uint32_t Int32Array part3 test3 INT32_MAX i32_load8_u_default32", null],
  ["db.t3.micro ml.t3.medium screens-5.0.0-t3.63.tgz", null],
  ["sha512-myRT3DiWPHqho5PrJaIRyaMv2kgYf0mUVgBNOYMuCH5Ki1yEiQaf", null],
  ["t3.chat T3Chat t3-chat-light @t3dotgg", null],
  ["uT3vstAtepqSm bT3tnUiPNgnTXzc AT3( XT3: __t3f t3u-", null],
];

NodeTest.test("rebrand rules", () => {
  for (const [input, want] of cases) NodeAssert.equal(rebrandText(input), want ?? input, input);
});

NodeTest.test("hosts flatten to one label under braio.ai", () => {
  for (const [input, want] of [
    [
      "https://t3.codes https://relay.t3.codes ingest.t3.codes",
      "https://mangal.braio.ai https://relay-mangal.braio.ai ingest-mangal.braio.ai",
    ],
    [
      "nightly.app.t3.codes ${branch}-nightly.app.t3.codes legal@t3.codes",
      "nightly-app-mangal.braio.ai ${branch}-nightly-app-mangal.braio.ai team@braio.ai",
    ],
    ["t3coderelay.com other.t3coderelay.com", "relay-mangal.braio.ai other-relay-mangal.braio.ai"],
  ])
    NodeAssert.equal(rebrandText(input), want, input);
});

NodeTest.test("upstream issue links become plain text outside tests", () => {
  const drop = (t) => rebrandText(t, { dropUpstreamLinks: true });
  NodeAssert.equal(
    drop("see [#25661](https://github.com/pingdotgg/t3code/pull/25661) here"),
    "see #25661 here",
  );
  NodeAssert.equal(
    drop('{"pr":"https://github.com/pingdotgg/t3code/pull/38356/files"}'),
    '{"pr":"upstream #38356"}',
  );
  NodeAssert.equal(drop("Since pingdotgg/t3code#24813, links"), "Since upstream #24813, links");
  NodeAssert.equal(
    rebrandText(String.raw`/^(?:x |pingdotgg\/t3code#\d+$)/`),
    String.raw`/^(?:x |upstream #\d+$)/`,
  );
  NodeAssert.equal(
    drop(
      "// Node issue: x\n// Workaround PR: https://github.com/pingdotgg/t3code/pull/25825\nconst a = 1;\n",
    ),
    "// Node issue: x\nconst a = 1;\n",
  );
  NodeAssert.equal(
    drop("https://github.com/pingdotgg/t3code/releases"),
    "https://github.com/braio-ai/mangal/releases",
  );
  NodeAssert.equal(
    rebrandText("https://github.com/pingdotgg/t3code/pull/42"),
    "https://github.com/braio-ai/mangal/pull/42",
  );
});

NodeTest.test("company, mailboxes and PostHog key", () => {
  for (const [input, want] of [
    ["T3 Tools, Inc. and T3 Tools Inc. and T3 Tools", "Braio and Braio and Braio"],
    [
      "legal@t3.tools security@t3.codes hello@t3tools.com bench@t3.codes",
      "team@braio.ai team@braio.ai team@braio.ai team@braio.ai",
    ],
    ['"uuid": "snap-shot@t3.codes"', '"uuid": "snap-shot@mangal.braio.ai"'],
    [
      'withDefault("phc_XOWci4oZP4VvLiEyrFqkFjP4CZn55mjYYBMREK5Wd6m")',
      'withDefault("phc_REPLACE_WITH_MANGAL_POSTHOG_KEY")',
    ],
  ])
    NodeAssert.equal(rebrandText(input), want, input);
});

NodeTest.test("names baked into binaries stay", () => {
  const baked = /(?<![A-Za-z0-9])(?:t3_write_pty)/g;
  NodeAssert.equal(
    rebrandText("env.t3_write_pty t3_thread_read", { baked }),
    "env.t3_write_pty mangal_thread_read",
  );
});

NodeTest.test("patches: brand words only", () => {
  NodeAssert.equal(
    rebrandText("var t3=T3c; T3CODE_HOME", { wordsOnly: true }),
    "var t3=T3c; MANGAL_HOME",
  );
});

NodeTest.test("converted MCP prefix regex keeps tool names intact", () => {
  const src = rebrandText(String.raw`^(?:mcp[-_]{1,2})?t3[-_ ]?code(?:__|[-_.:/ ])(?<tool>.+)$`);
  const re = new RegExp(src, "i");
  for (const label of [
    "mcp__mangal-code__x",
    "mcp__mangal_code__x",
    "mcp__mangal__x",
    "Mangal x",
    "mangal.x",
    "mangal:x",
    "mangal-code · x".replace(" · ", "."),
    "Mangal-Code.x",
  ])
    NodeAssert.equal(re.exec(label)?.groups?.tool, "x", label);
  NodeAssert.equal(re.exec("mangal_queue"), null);
  NodeAssert.equal(re.exec("mangal-queue"), null);
});

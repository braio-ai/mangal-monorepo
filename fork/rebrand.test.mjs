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
    "https://CLERK.BRAIO.AI./v1 ai\\.braio\\.mangal\\.webauthn name=Mangal",
  ],
  [
    "com.t3tools.T3Code.png com.t3tools.t3code.png client_label=T3+Code+Mobile",
    "ai.braio.Mangal.png ai.braio.mangal.png client_label=Mangal+Mobile",
  ],
  ["the-host-runs-an-older-t3-code", "the-host-runs-an-older-mangal"],
  ["<RCTT3SourceTextViewProtocol>", "<RCTMangalSourceTextViewProtocol>"],
  [
    "t3-code-delegate_task t3-code-c26f2f1f Run mcp_t3-code_delegate_task t3-code-lime-320.webp",
    "mangal-code-delegate_task mangal-code-c26f2f1f Run mcp_mangal-code_delegate_task mangal-lime-320.webp",
  ],
  [
    "printf '  Run %st3%s to use T3 Code here, or %st3 up%s'",
    "printf '  Run %smangal%s to use Mangal here, or %smangal up%s'",
  ],
  // must stay
  ["Apples green\\t3\\tAfter https://t3.gg/blog", null],
  ["uint32_t Int32Array part3 test3 INT32_MAX i32_load8_u_default32", null],
  ["db.t3.micro ml.t3.medium screens-5.0.0-t3.63.tgz", null],
  ["sha512-myRT3DiWPHqho5PrJaIRyaMv2kgYf0mUVgBNOYMuCH5Ki1yEiQaf", null],
  ["t3.chat T3Chat t3-chat-light @t3dotgg", null],
  ["uT3vstAtepqSm bT3tnUiPNgnTXzc AT3( XT3: __t3f t3u-", null],
  ["%st3x %st30", null],
];

NodeTest.test("rebrand rules", () => {
  for (const [input, want] of cases) NodeAssert.equal(rebrandText(input), want ?? input, input);
});

NodeTest.test(
  "the npm package `t3` becomes @braio/mangal; the command and labels stay mangal",
  () => {
    for (const [input, want] of [
      [
        "npx t3 triage, sudo npx t3 browser setup",
        "npx @braio/mangal triage, sudo npx @braio/mangal browser setup",
      ],
      [
        "`npx t3@latest` `npx t3@<version>` Keep using npx t3.",
        "`npx @braio/mangal@latest` `npx @braio/mangal@<version>` Keep using npx @braio/mangal.",
      ],
      ["`${runner} t3@${targetVersion}`", "`${runner} @braio/mangal@${targetVersion}`"],
      [
        "npm install --global --prefix ${quote(installation.prefix)} t3@${targetVersion}",
        "npm install --global --prefix ${quote(installation.prefix)} @braio/mangal@${targetVersion}",
      ],
      [
        "`npm uninstall -g t3`, `npm view t3@<v> version`, `npm dist-tag add t3@<v> nightly`",
        "`npm uninstall -g @braio/mangal`, `npm view @braio/mangal@<v> version`, `npm dist-tag add @braio/mangal@<v> nightly`",
      ],
      [
        '/home/u/.npm/_npx/abc/node_modules/t3/dist/bin.mjs lib/node_modules/t3"',
        '/home/u/.npm/_npx/abc/node_modules/@braio/mangal/dist/bin.mjs lib/node_modules/@braio/mangal"',
      ],
      [
        String.raw`/^(.*)\/lib\/node_modules\/t3\/(?:dist\/bin\.mjs|bin\/t3\.mjs)$/`,
        String.raw`/^(.*)\/lib\/node_modules\/@braio\/mangal\/(?:dist\/bin\.mjs|bin\/mangal\.mjs)$/`,
      ],
      [
        'args: ["view", "--global", "--json", `t3@${spec}`, "version", "t3code"]',
        'args: ["view", "--global", "--json", `@braio/mangal@${spec}`, "version", "mangal"]',
      ],
      ["https://registry.npmjs.org/t3/${spec}", "https://registry.npmjs.org/@braio/mangal/${spec}"],
      [
        'manifest.name !== "t3" || `{"name":"t3","version":"1"}` NPM_LAUNCHER_PACKAGE_NAME = "t3";',
        'manifest.name !== "@braio/mangal" || `{"name":"@braio/mangal","version":"1"}` NPM_LAUNCHER_PACKAGE_NAME = "@braio/mangal";',
      ],
      [
        'return channel === undefined ? "t3" : `t3@${channel}`;',
        'return channel === undefined ? "@braio/mangal" : `@braio/mangal@${channel}`;',
      ],
      [
        "The `t3` npm package. Configure `t3` on npm. whatever \\`t3\\` npm resolves",
        "The `@braio/mangal` npm package. Configure `@braio/mangal` on npm. whatever \\`@braio/mangal\\` npm resolves",
      ],
      [
        "npm-launcher holds t3@$built, expected t3@$RELEASE_VERSION. Make sure package t3 has a trusted publisher",
        "npm-launcher holds @braio/mangal@$built, expected @braio/mangal@$RELEASE_VERSION. Make sure package @braio/mangal has a trusted publisher",
      ],
      // The command, version labels, the manifest field and the private workspace name stay `mangal`.
      [
        "run `t3 update`; Reconnected on t3@{version}. Service updated · t3@${v} t3@0.0.45 pair",
        "run `mangal update`; Reconnected on mangal@{version}. Service updated · mangal@${v} mangal@0.0.45 pair",
      ],
      [
        '"name": "t3", bin: { t3: "./bin/t3.mjs" }, t3: { databaseMigration }, npx t3code',
        '"name": "mangal", bin: { mangal: "./bin/mangal.mjs" }, mangal: { databaseMigration }, npx mangal',
      ],
      ["npm install -g foo. Then run t3 serve", "npm install -g foo. Then run mangal serve"],
    ])
      NodeAssert.equal(rebrandText(input), want, input);
  },
);

NodeTest.test("hosts flatten to one label under braio.ai", () => {
  for (const [input, want] of [
    [
      "https://t3.codes https://relay.t3.codes ingest.t3.codes",
      "https://braio.ai/mangal https://relay-mangal.braio.ai ingest-mangal.braio.ai",
    ],
    [
      "nightly.app.t3.codes ${branch}-nightly.app.t3.codes legal@t3.codes",
      "nightly-app-mangal.braio.ai ${branch}-nightly-app-mangal.braio.ai team@braio.ai",
    ],
    ["t3coderelay.com other.t3coderelay.com", "relay-mangal.braio.ai other-relay-mangal.braio.ai"],
    ["with T3 Tools, Inc. Using it", "with Braio. Using it"],
    ["T3 Tools, Inc. owns it", "Braio owns it"],
    [
      "see https://t3.codes. Or t3.codes/download",
      "see https://braio.ai/mangal. Or braio.ai/mangal/download",
    ],
    [
      "curl -fsSL https://t3.codes/install.sh | sh",
      "curl -fsSL https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main/scripts/install.sh | sh",
    ],
    [
      "https://t3.codes/schema/t3.json",
      "https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main/packages/shared/schema/mangal.json",
    ],
    [
      "https://t3.codes/mobile https://t3.codes/privacy-policy",
      "https://braio.ai/mobile https://braio.ai/privacy-policy",
    ],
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
    "https://github.com/braio-ai/mangal-monorepo/releases",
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
      "https://t3-task-cache.pinglabs.workers.dev/projects/t3code",
      "https://mangal-task-cache.invalid/projects/mangal",
    ],
    [
      'ARK85ZXQ4Z.ai.braio.mangal url: "https://u.expo.dev/d763fcb8-d37c-41ea-a773-b54a0ab4a454" d763fcb8-d37c-41ea-a773-b54a0ab4a454',
      'G292C8CN3X.ai.braio.mangal url: "https://u.expo.dev/0b57f574-3ff1-401a-8570-d2d34964f288" 0b57f574-3ff1-401a-8570-d2d34964f288',
    ],
    ['relyingParty: "clerk.t3.codes"', 'relyingParty: "clerk.braio.ai"'],
    [
      'https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824 "ascAppId": "6787819824"',
      'https://apps.apple.com/app/id6851333464 "ascAppId": "6851333464"',
    ],
    [
      'withDefault("phc_XOWci4oZP4VvLiEyrFqkFjP4CZn55mjYYBMREK5Wd6m")',
      'withDefault("phc_REPLACE_WITH_MANGAL_POSTHOG_KEY")',
    ],
  ])
    NodeAssert.equal(rebrandText(input), want, input);
});

NodeTest.test("T3 glyph becomes the Braio mark in any separator style", () => {
  const glyph =
    "M33.4509 93V47.56H15.5309V37H64.3309V47.56H46.4109V93H33.4509ZM86.7253 93.96C82.832 93.96 78.9653 93.4533 75.1253 92.44C71.2853 91.3733 68.032 89.88 65.3653 87.96L70.4053 78.04C72.5386 79.5867 75.0186 80.8133 77.8453 81.72C80.672 82.6267 83.5253 83.08 86.4053 83.08C89.6586 83.08 92.2186 82.44 94.0853 81.16C95.952 79.88 96.8853 78.12 96.8853 75.88C96.8853 73.7467 96.0586 72.0667 94.4053 70.84C92.752 69.6133 90.0853 69 86.4053 69H80.4853V60.44L96.0853 42.76L97.5253 47.4H68.1653V37H107.365V45.4L91.8453 63.08L85.2853 59.32H89.0453C95.9253 59.32 101.125 60.8667 104.645 63.96C108.165 67.0533 109.925 71.0267 109.925 75.88C109.925 79.0267 109.099 81.9867 107.445 84.76C105.792 87.48 103.259 89.6933 99.8453 91.4C96.432 93.1067 92.0586 93.96 86.7253 93.96Z";
  for (const d of [
    glyph,
    glyph.replace(/(\d) (\d|-)/g, "$1,$2").replace("M33.4509 93", "M33.4509,93"),
  ]) {
    const out = rebrandText(`<path d="${d}"/>`);
    NodeAssert.ok(out.startsWith('<path d="M59.601 37.219C'), out.slice(0, 60));
    NodeAssert.ok(!out.includes("M33.4509"));
  }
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

NodeTest.test("sync formats the Rust crates under native/", async (t) => {
  const NodeChildProcess = await import("node:child_process");
  const NodeFS = await import("node:fs");
  const NodeOS = await import("node:os");
  const NodePath = await import("node:path");
  if (NodeChildProcess.spawnSync("cargo", ["--version"]).status !== 0) {
    t.skip("cargo is not on PATH");
    return;
  }
  const root = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "mangal-sync-fmt-"));
  try {
    const crate = NodePath.join(root, "native/demo");
    NodeFS.mkdirSync(NodePath.join(crate, "src"), { recursive: true });
    NodeFS.writeFileSync(
      NodePath.join(crate, "Cargo.toml"),
      '[package]\nname = "demo"\nversion = "0.1.0"\nedition = "2021"\n',
    );
    const lib = NodePath.join(crate, "src/lib.rs");
    NodeFS.writeFileSync(lib, "pub fn a( ) {}");
    const script = NodePath.join(import.meta.dirname, "sync-upstream.sh");
    const result = NodeChildProcess.spawnSync("bash", [script, "--fmt-rust", root], {
      cwd: root,
      encoding: "utf8",
    });
    NodeAssert.equal(result.status, 0, result.stderr);
    NodeAssert.equal(NodeFS.readFileSync(lib, "utf8"), "pub fn a() {}\n");
  } finally {
    NodeFS.rmSync(root, { recursive: true, force: true });
  }
});

#!/usr/bin/env node
// Deterministic T3 Code -> Mangal rebrand. Run on a pristine upstream tree:
//   node fork/rebrand.mjs <dir> [--check]
// Rewrites file contents and renames paths in place. Same input -> same output,
// so every upstream sync can rerun it and git merges renamed-vs-renamed trees.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

// Cloudflare serves only third-level names under braio.ai, so every upstream host flattens to one
// label: `nightly.app.t3.codes` -> `nightly-app-mangal.braio.ai`. Bare `t3.codes` then moves to
// braio.ai/mangal (see SITE_URL).
const HOST_ZONES = [
  ["t3coderelay.com", "relay-mangal", "braio.ai"],
  ["t3.codes", "mangal", "braio.ai"],
];

// Mangal's site is a section of braio.ai, built in the braio-website repository, so `t3.codes`
// (now `mangal.braio.ai`) moves under it. Install scripts and the project-file schema are not on
// that site: they are served from this repository's `main`.
const MANGAL_RAW = "https://raw.githubusercontent.com/braio-ai/mangal-monorepo/main";
export const SITE_URL = [
  /(?<![-\w.@\\])(https?:\/\/)?mangal\.braio\.ai((?:\/[\w.-]*)*)/gi,
  (_, scheme = "", rawPath = "") => {
    const [, path, dots] = /^(.*?)(\.*)$/.exec(rawPath);
    if (/^\/install\.(sh|ps1)$/.test(path)) return `${MANGAL_RAW}/scripts${path}${dots}`;
    if (/^\/schema\/[\w-]+\.json$/.test(path))
      return `${MANGAL_RAW}/packages/shared/schema/mangal.json${dots}`;
    if (/^\/(mobile|legal|privacy-policy|terms-of-service|security-policy)$/.test(path))
      return `${scheme}braio.ai${path}${dots}`;
    return `${scheme}braio.ai/mangal${path === "/" ? "" : path}${dots}`;
  },
];

// Never rewritten: third-party code and legal notices (MIT requires keeping them).
const SKIP_CONTENT = [
  /^\.repos\//,
  /^third-party-licenses\//,
  /(^|\/)(LICEN[CS]E|NOTICE|COPYING)(\.(md|txt)|-[A-Z0-9.-]+)?$/i,
];
// Vendored minified patches: only rewrite unambiguous brand words, never bare `t3`.
const BRAND_WORDS_ONLY = [/^patches\//];
const SKIP_PATH_RENAME = [/^\.repos\//, /^third-party-licenses\//];

// Matches that must survive untouched (hashes, AWS instance types, vendored
// package versions like `-t3.19`, T3 Chat integration, people). LICENSE files are skipped whole.
const PROTECT = [
  /sha(?:1|256|384|512)-[A-Za-z0-9+/=]+/g,
  /base64,[A-Za-z0-9+/=]+/g,
  /\b(?:[a-z]+\.)?t[34][ag]?\.(?:nano|micro|small|medium|large|\d*xlarge)\b/g,
  /-t3\.\d+/g,
  /t3dotgg/g,
  /\bt3\.gg\b/g,
  /T3 Chat|T3Chat|T3CHAT|t3\.chat|t3-chat|t3chat/g,
];

// Regex sources that spell the brand loosely. `t3[-_ ]?code` matched the server id and the
// "T3 Code" label; the Mangal form matches `mangal-code`, `mangal_code` and a bare `mangal`
// label/prefix, but never the start of a `mangal_queue` tool name.
const REGEX_FORMS = [[/t3\[-_ \]\?code/g, "mangal(?:[-_]code|(?=__|[.:/ ]|$))"]];

// Owner and repo map independently (pingdotgg -> braio-ai, t3code -> mangal), so in tests
// `pingdotgg/t3code` becomes `braio-ai/mangal`: parsers that split owner/name stay consistent.
// Outside tests the slug names the real repository (see REPO_SLUG).
const LITERALS = [
  ["com.t3tools.t3code", "ai.braio.mangal"],
  ["com.t3tools", "ai.braio"],
  ["t3tools.com", "braio.ai"],
  ["t3.tools", "braio.ai"],
  ["T3 Tools, Inc.", "Braio"],
  ["T3 Tools Inc.", "Braio"],
  ["T3 Tools Inc", "Braio"],
  ["T3 Tools", "Braio"],
  ["@t3tools", "@mangal"],
];
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Each literal also matches its regex-escaped spelling (`com\.t3tools\.t3code`); dotted names
// (domains, bundle ids) also match escaped; domains match case-insensitively (`CLERK.T3.CODES`).
// Bundle ids stay case-sensitive: Linux keeps both `com.t3tools.T3Code` and `com.t3tools.t3code`.
const LITERAL_RES = LITERALS.flatMap(([from, to]) => {
  const flags = from.includes(".") && !from.startsWith("com.") ? "gi" : "g";
  const pairs = [[new RegExp(escapeRe(from), flags), to]];
  if (from.includes("."))
    pairs.unshift([
      new RegExp(escapeRe(from.replaceAll(".", "\\.")), flags),
      to.replaceAll(".", "\\."),
    ]);
  return pairs;
});

const shapeCase = (m, to) =>
  m === m.toUpperCase() && m !== m.toLowerCase() ? to.toUpperCase() : to;
// Escaped (`preview\.t3\.codes`) first, then plain; subdomain labels join with "-".
const HOST_RES = HOST_ZONES.flatMap(([zone, label, apex]) =>
  [
    ["\\\\\\.", "\\."], // regex `\\\.` = a backslash then a dot
    ["\\.", "."],
  ].map(([dot, out]) => {
    const z = zone.split(".").map(escapeRe).join(dot);
    // A lone leading dot (`prod-[a-z0-9]+\.t3coderelay\.com`, `*.t3.codes`) joins as "-" too.
    const re = new RegExp(
      `((?:[A-Za-z0-9-]+${dot})*[A-Za-z0-9-]+${dot}|${dot})?${z}(?![A-Za-z0-9-])`,
      "gi",
    );
    return [
      re,
      (m, sub = "") => {
        const subLabels = sub ? sub.slice(0, -out.length).split(out).join("-") + "-" : "";
        return shapeCase(m, `${subLabels}${label}${out}${apex.split(".").join(out)}`);
      },
    ];
  }),
);

// Every mailbox on an upstream domain goes to one Braio inbox. `snap-shot@t3.codes` is a GNOME
// extension UUID, not a mailbox, so it only follows the host rule.
const EMAIL = [
  /([A-Za-z0-9._%+-]+)@(?:[A-Za-z0-9-]+\.)*(?:t3\.codes|t3\.tools|t3tools\.com)(?![A-Za-z0-9-])/gi,
  (m, local) => (local === "snap-shot" ? m : "team@braio.ai"),
];
// Upstream's PostHog project key; Mangal supplies its own.
const POSTHOG_KEY = [/\bphc_[A-Za-z0-9]{20,}\b/g, "phc_REPLACE_WITH_MANGAL_POSTHOG_KEY"];

// The "T3" glyph (wordmark, widget mark, DMG, logo.svg) becomes the Braio mark from
// braio-platform/frontend/brand/icon.svg, fitted into the glyph's box so every viewBox still holds.
const T3_GLYPH =
  "M33.4509 93V47.56H15.5309V37H64.3309V47.56H46.4109V93H33.4509ZM86.7253 93.96C82.832 93.96 78.9653 93.4533 75.1253 92.44C71.2853 91.3733 68.032 89.88 65.3653 87.96L70.4053 78.04C72.5386 79.5867 75.0186 80.8133 77.8453 81.72C80.672 82.6267 83.5253 83.08 86.4053 83.08C89.6586 83.08 92.2186 82.44 94.0853 81.16C95.952 79.88 96.8853 78.12 96.8853 75.88C96.8853 73.7467 96.0586 72.0667 94.4053 70.84C92.752 69.6133 90.0853 69 86.4053 69H80.4853V60.44L96.0853 42.76L97.5253 47.4H68.1653V37H107.365V45.4L91.8453 63.08L85.2853 59.32H89.0453C95.9253 59.32 101.125 60.8667 104.645 63.96C108.165 67.0533 109.925 71.0267 109.925 75.88C109.925 79.0267 109.099 81.9867 107.445 84.76C105.792 87.48 103.259 89.6933 99.8453 91.4C96.432 93.1067 92.0586 93.96 86.7253 93.96Z";
const BRAIO_MARK =
  "M59.601 37.219C61.19 36.986 63.368 37.371 64.863 37.9C67.972 38.998 70.511 41.296 71.911 44.281C73.92 48.546 73.294 53.622 70.05 57.045C68.011 59.196 66.202 59.836 65.1 62.982C64.71 64.114 64.587 65.322 64.741 66.51C64.996 68.641 66.007 70.219 67.596 71.633C68.217 72.186 68.909 72.676 69.508 73.259C70.502 74.215 71.31 75.346 71.894 76.594C73.29 79.584 73.419 83.011 72.253 86.097C69.95 92.342 62.418 95.244 56.32 92.957C53.649 91.863 52.94 90.748 51.037 88.821C49.228 87.018 47.431 85.203 45.645 83.377L39.522 77.238C38.449 76.16 36.619 74.421 35.809 73.235C34.58 71.408 33.811 69.309 33.568 67.12C33.116 62.964 34.437 58.944 37.369 55.989C38.139 55.213 38.899 54.415 39.668 53.635L45.014 48.197L50.199 42.904C53.123 39.916 55.111 37.675 59.601 37.219ZM69.857 37.001L76.61 37.019C79.915 37.023 82.178 36.782 85.246 38.385C88.19 39.958 90.403 42.618 91.415 45.799C92.854 50.387 91.49 55.309 87.979 58.539C86.469 59.928 85.219 60.384 84.21 62.354C82.82 65.049 83.348 68.336 85.512 70.46C86.593 71.503 87.958 72.168 89.025 73.41C90.114 74.677 90.893 76.108 91.408 77.695C92.38 80.768 92.112 84.098 90.662 86.975C89.008 90.204 86.409 92.322 82.987 93.431C80.683 94.121 77.584 93.939 75.119 93.937L68.104 93.926C70.368 92.704 72.367 90.626 73.635 88.394C76.512 83.381 75.888 77.095 72.082 72.745C70.243 70.652 68.118 69.948 67.388 67.085C66.796 65.101 67.422 62.59 68.951 61.128C70.804 59.355 72.362 58.085 73.687 55.746C75.44 52.681 75.883 49.039 74.916 45.643C73.843 41.804 71.525 38.94 68.071 37.006L69.857 37.001Z";
// Match any separators, so Android's comma-separated pathData counts too.
const T3_GLYPH_RE = new RegExp(
  T3_GLYPH.match(/[A-Za-z]|-?\d+(?:\.\d+)?/g)
    .map(escapeRe)
    .join("[\\s,]*"),
  "g",
);

// Links to upstream issues, PRs and discussions would point at the wrong tracker after the rename,
// so outside tests they become plain text: `[text](url)` -> `text`, a bare link or ref -> `upstream #N`.
const UPSTREAM_ITEM = String.raw`https?://github\.com/pingdotgg/t3code/(?:issues|pull|discussions)/(\d+)[^\s)"'\]>]*`;
const UPSTREAM_LINKS = [
  // A comment line that only points at an upstream PR (`// Workaround PR: <url>`) goes entirely.
  [new RegExp(String.raw`^[ \t]*(?://|#)[^\n]*?${UPSTREAM_ITEM}[ \t]*\r?\n`, "gm"), ""],
  [new RegExp(String.raw`\[([^\]\n]*)\]\(${UPSTREAM_ITEM}\)`, "g"), (_, text) => text],
  [new RegExp(`<?${UPSTREAM_ITEM}>?`, "g"), (_, n) => `upstream #${n}`],
  [/\bpingdotgg\/t3code#(\d+)/g, (_, n) => `upstream #${n}`],
];
// Mangal's GitHub repository. Applied outside tests only, where the slug must resolve.
const REPO_SLUG = [/\bpingdotgg\/t3code(?![\w-])/g, "braio-ai/mangal-monorepo"];
// Upstream publishes its npm launcher as `t3`; npm refused a bare `mangal`, so ours is
// `@braio/mangal`. Only spots that name the npm package change: the `t3` command and
// `t3@{version}` labels still become `mangal`.
export const NPM_PACKAGE = "@braio/mangal";
const PKG_END = String.raw`(?![\w-]|\.\w)`;
const NPM_PACKAGE_RES = [
  // `npx t3 triage`, `npx t3@latest`, `${runner} t3@${version}`
  new RegExp(String.raw`(?<=\b(?:npx|bunx|pnpm dlx) |\$\{runner\} )t3${PKG_END}`, "g"),
  // `npm install -g t3@1.0`, `npm uninstall -g t3`, `npm view t3@x`, `npm dist-tag add t3@x nightly`
  new RegExp(
    String.raw`(?<=\bnpm (?:install|i|uninstall|view|info|dist-tag add|dist-tag rm)\b(?:(?!\. )[^\n"\x60])*?\s)t3${PKG_END}`,
    "g",
  ),
  /(?<=node_modules\/)t3(?=\/|["'`]|$)/gm,
  /(?<=registry\.npmjs\.org\/)t3(?=\/)|(?<=npmjs\.com\/package\/)t3(?![\w-])/g,
  // `npm view` args: ["view", ..., `t3@${spec}`, "version", "t3code"]
  /(?<="view",[^\n\]]*?`)t3(?=@)/g,
  // Prose about the published package: "the `t3` npm package", "Configure `t3` on npm".
  /(?<=`)t3(?=\\?` (?:npm|on npm|launcher tarball)\b)/g,
  /(?<=trusted publisher for `)t3(?=`)|(?<=\bpackage )t3(?= has\b)/g,
  /(?<=npm-launcher holds |, expected )t3(?=@\$)/g,
];
// The launcher manifest's `name`. The private workspace `"name": "t3"` stays `mangal`.
const NPM_NAME_RE =
  /(?<=\bname [!=]== |manifest\.name, |NPM_LAUNCHER_PACKAGE_NAME = |"name":|\{ name: )"t3"(?=[\s,);]|$)/gm;

function rebrandNpmPackage(s) {
  for (const re of NPM_PACKAGE_RES) s = s.replace(re, NPM_PACKAGE);
  return s
    .replace(NPM_NAME_RE, `"${NPM_PACKAGE}"`)
    .replace(/(?<=node_modules\\\/)t3(?=\\\/)/g, NPM_PACKAGE.replace("/", "\\/"))
    .replaceAll(
      'channel === undefined ? "t3" : `t3@${channel}`',
      `channel === undefined ? "${NPM_PACKAGE}" : \`${NPM_PACKAGE}@\${channel}\``,
    );
}

const IS_TEST =
  /(^|\/)(__tests__|fixtures|testkit|testing)\/|\.(test|spec|e2e)\.[cm]?[jt]sx?$|_test\.go$/;

// GitHub owners compare case-insensitively, so keep the case shape: PingDotGG -> Braio-AI.
const OWNER = [
  /pingdotgg/gi,
  (m) =>
    m === m.toLowerCase()
      ? "braio-ai"
      : m === m.toUpperCase()
        ? "BRAIO-AI"
        : m[4] === "D"
          ? "Braio-AI"
          : "Braio-ai",
];

// Lowercase compounds where `t3` is glued to a lowercase word (module/package ids).
const LOWER_COMPOUNDS =
  /^(?:highlights|terminal|voicetranscription|reviewdiff|nativecontrols|widgetexpiry|composereditor|agent|env|previewtunnel|dev|connect|sourcetext)/;
const SUFFIXES = ["code", "Code", "CODE", "tools", "Tools", "TOOLS"];
// `t3tools`/`T3Tools`/`T3TOOLS` is the org (`t3tools/t3code`); camel `t3Tools` is a variable (MCP tools list).
const isOrgTools = (upper, sep, w) => sep === "" && (upper ? w !== "tools" : w === "tools");
const isAlnum = (c) => c !== undefined && /[A-Za-z0-9]/.test(c);
const isLower = (c) => c !== undefined && /[a-z]/.test(c);
const isUpper = (c) => c !== undefined && /[A-Z]/.test(c);

/** Rewrite every brand `t3`/`T3` token; `wordsOnly` skips bare `t3`. */
export function rebrandTokens(s, wordsOnly = false) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ((ch !== "t" && ch !== "T") || s[i + 1] !== "3") {
      out += ch;
      i++;
      continue;
    }
    const upper = ch === "T";
    const prev = s[i - 1];
    let j = i + 2;
    let suffix = "";
    let keep = "";
    const spaces = /^ +/.exec(s.slice(j, j + 8))?.[0] ?? " ";
    for (const sep of ["", spaces, "_", "-", "%20", "+"]) {
      const w = SUFFIXES.find((x) => s.startsWith(sep + x, j));
      // "T3 code"/"t3 Tools" in prose are not the brand; only "T3 Code"/"T3 CODE".
      const isTools = w !== undefined && /^tools$/i.test(w);
      if (w && (!isTools || isOrgTools(upper, sep, w))) {
        suffix = w;
        // `t3-code`/`t3_code` is the MCP server id; keep `-code` so it never equals the `mangal_` tool prefix.
        j += sep.length + w.length;
        // ...but a slug of "T3 Code" (`#...-t3-code-does-not-answer`, `t3-code-concepts/`) is the product.
        const slugWord =
          // Slug words are plain letter words; MCP names continue with `_` (`-delegate_task`) or hex ids.
          (/^-[a-z]+(?:-[a-z0-9]+)*(?=$|[^A-Za-z0-9_])/i.test(s.slice(j, j + 80)) &&
            !/^-(direct|thread)\b/.test(s.slice(j))) ||
          (sep === "-" && prev === "-" && /[a-z]/.test(s[i - 2] ?? "")); // "...-older-t3-code"
        if ((sep === "-" || sep === "_") && !slugWord) keep = sep + w;
        break;
      }
    }
    // `t3code` is unambiguous even glued to text ("\x1b[36mt3code", "%20t3code", "\u0000T3 Code"); bare `t3` is not.
    let slashes = 0;
    while (s[i - 1 - slashes] === "\\") slashes++;
    // "\t3" is a tab then 3; "Apples\t3\t" must not become "\mangal".
    if (slashes % 2 === 1 && !suffix) {
      out += ch;
      i++;
      continue;
    }
    const afterEscape = /[ntr]/.test(prev ?? "") && s[i - 2] === "\\"; // "\nt3McpExtension"
    const urlEncoded = /^%[0-9A-Fa-f]{2}$/.test(s.slice(i - 3, i)); // "urn%3At3%3Aparams"
    const printfArg = prev === "s" && s[i - 2] === "%"; // "Run %st3%s"
    const leftOk =
      !isAlnum(prev) ||
      afterEscape ||
      urlEncoded ||
      printfArg ||
      (upper && isLower(prev) && isLower(s[i - 2])) ||
      suffix !== "";
    if (!leftOk) {
      out += ch;
      i++;
      continue;
    }
    const next = s[j];
    let rightOk;
    if (suffix) rightOk = !/[0-9]/.test(next ?? ""); // t3coderelay, t3codeWebAuthn are brand
    else if (wordsOnly) rightOk = false;
    else if (next === undefined || !isAlnum(next) || isUpper(next)) rightOk = true;
    else rightOk = !upper && LOWER_COMPOUNDS.test(s.slice(j));
    if (!rightOk) {
      out += ch;
      i++;
      continue;
    }
    const screaming =
      /^(CODE|TOOLS)$/.test(suffix) ||
      (upper &&
        !suffix &&
        ((next === "_" && /[A-Z0-9]/.test(s[j + 1] ?? "")) ||
          (prev === "_" && /[A-Z0-9]/.test(s[i - 2] ?? "")) ||
          (isUpper(next) && isUpper(s[j + 1]))));
    out += (screaming ? "MANGAL" : upper ? "Mangal" : "mangal") + keep;
    i = j;
  }
  return out;
}

export function rebrandText(
  text,
  { wordsOnly = false, baked = null, dropUpstreamLinks = false } = {},
) {
  const kept = [];
  let s = text;
  if (dropUpstreamLinks) for (const [re, to] of UPSTREAM_LINKS) s = s.replace(re, to);
  // Checks of those refs (`/pingdotgg\/t3code#\d+/`) follow them, in tests too.
  s = s.replace(/pingdotgg\\\/t3code#/g, "upstream #");
  const hide = (m) => `\u0000${kept.push(m) - 1}\u0000`;
  if (dropUpstreamLinks) s = s.replace(REPO_SLUG[0], () => hide(REPO_SLUG[1]));
  for (const re of PROTECT) s = s.replace(re, hide);
  if (baked) s = s.replace(baked, hide);
  s = s.replace(T3_GLYPH_RE, BRAIO_MARK);
  for (const [re, to] of REGEX_FORMS) s = s.replace(re, to);
  s = s.replace(EMAIL[0], EMAIL[1]).replace(POSTHOG_KEY[0], POSTHOG_KEY[1]);
  // Upstream's own Workers (remote task cache) until Mangal runs its own: `.invalid` never resolves.
  s = s.replace(/([A-Za-z0-9-]+)\.pinglabs\.workers\.dev/g, "$1.invalid");
  for (const [re, to] of HOST_RES) s = s.replace(re, to);
  s = s.replace(SITE_URL[0], SITE_URL[1]);
  // `Inc.` can end a sentence: keep that period when the company name is replaced.
  s = s.replace(/T3 Tools,? Inc\.(?=\s+[A-Z]|\s*$)/gm, "Braio.");
  for (const [re, to] of LITERAL_RES) s = s.replace(re, (m) => shapeCase(m, to));
  s = s.replace(OWNER[0], OWNER[1]);
  // Upstream's Apple team and Expo (EAS) project become the developer's team and @braio-ai/mangal-code.
  s = s.replaceAll("ARK85ZXQ4Z", "G292C8CN3X");
  s = s.replaceAll(
    "https://u.expo.dev/d763fcb8-d37c-41ea-a773-b54a0ab4a454",
    "https://u.expo.dev/0b57f574-3ff1-401a-8570-d2d34964f288",
  );
  s = s.replaceAll("d763fcb8-d37c-41ea-a773-b54a0ab4a454", "0b57f574-3ff1-401a-8570-d2d34964f288");
  // Mangal's Clerk Frontend API is `clerk.braio.ai`, not the flattened `clerk.t3.codes`.
  s = s.replace(/(?<![-\w])clerk-mangal\.braio\.ai/gi, (m) => shapeCase(m, "clerk.braio.ai"));
  // Upstream's App Store app becomes Mangal Code; its listing slug is upstream's name.
  s = s.replace(
    /apps\.apple\.com\/us\/app\/[\w-]+\/id6787819824/g,
    "apps.apple.com/app/id6851333464",
  );
  s = s.replaceAll("6787819824", "6851333464");
  // React Native codegen prefixes component names with RCT, hiding the camelCase boundary.
  s = s.replace(/\bRCTT3(?=[A-Z])/g, "RCTMangal");
  if (!wordsOnly) s = rebrandNpmPackage(s);
  s = rebrandTokens(s, wordsOnly);
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => kept[Number(n)]);
}

function walk(root, rel = "", acc = []) {
  for (const e of NodeFS.readdirSync(NodePath.join(root, rel), { withFileTypes: true })) {
    if (e.name === ".git" || e.name === "node_modules") continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walk(root, r, acc);
    else if (e.isFile()) acc.push(r);
  }
  return acc;
}

const isBinary = (buf) => buf.subarray(0, 8192).includes(0);
const MEDIA = /\.(ttf|otf|woff2?|png|jpe?g|gif|webp|ico|icns|glb|mp[34]|mov|webm|pdf)$/i;

// Names compiled into binaries (WASM imports like `t3_write_pty`, sqlite fixtures, native
// lib versions) can't be renamed there, so text that refers to them must keep them too.
function bakedNames(root, files) {
  const names = new Set();
  for (const rel of files) {
    if (MEDIA.test(rel) || SKIP_CONTENT.some((re) => re.test(rel))) continue;
    const buf = NodeFS.readFileSync(NodePath.join(root, rel));
    if (!isBinary(buf)) continue;
    for (const m of buf
      .toString("latin1")
      .matchAll(/(?<![A-Za-z0-9])[tT]3(?:code)?[-_][A-Za-z][A-Za-z0-9_-]{2,}/g))
      names.add(m[0]);
  }
  if (names.size === 0) return null;
  const esc = [...names]
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return { names: [...names], re: new RegExp(`(?<![A-Za-z0-9])(?:${esc.join("|")})`, "g") };
}

export function rebrandTree(root) {
  const files = walk(root);
  const baked = bakedNames(root, files);
  const words = new Map(); // collision check: target word -> set of source words
  const leftoverGlyphs = []; // a changed upstream glyph no longer matches T3_GLYPH
  let changed = 0;
  for (const rel of files) {
    if (SKIP_CONTENT.some((re) => re.test(rel))) continue;
    const abs = NodePath.join(root, rel);
    const buf = NodeFS.readFileSync(abs);
    if (isBinary(buf)) continue;
    const text = buf.toString("utf8");
    const wordsOnly = BRAND_WORDS_ONLY.some((re) => re.test(rel));
    const dropUpstreamLinks = !IS_TEST.test(rel);
    const next = rebrandText(text, { wordsOnly, baked: baked?.re ?? null, dropUpstreamLinks });
    if (next === text) continue;
    // Two different upstream identifiers in one file that end up identical = likely shadowing bug.
    const local = new Map();
    for (const w of new Set(text.match(/[A-Za-z0-9_$]*[tT]3[A-Za-z0-9_$]*/g))) {
      const t = rebrandText(w, { wordsOnly });
      if (t !== w) (local.get(t) ?? local.set(t, new Set()).get(t)).add(w);
    }
    // The bare brand (`t3`, `t3code`, `t3tools` -> `mangal`) merging is intended; report compound names only.
    for (const [t, src] of local)
      if (src.size > 1 && !/^(mangal|Mangal|MANGAL)$/.test(t)) words.set(`${rel}: ${t}`, src);
    if (/M33\.4509[\s,]*93V47\.56/.test(next)) leftoverGlyphs.push(rel);
    NodeFS.writeFileSync(abs, next);
    changed++;
  }
  // Rename deepest paths first so parent renames don't invalidate children.
  const renames = [];
  const dirs = new Set();
  for (const rel of files) {
    if (SKIP_PATH_RENAME.some((re) => re.test(rel))) continue;
    const parts = rel.split("/");
    for (let k = 1; k <= parts.length; k++) dirs.add(parts.slice(0, k).join("/"));
  }
  for (const p of [...dirs].sort((a, b) => b.split("/").length - a.split("/").length)) {
    const base = NodePath.posix.basename(p);
    const nb = rebrandText(base);
    if (nb === base) continue;
    const target = NodePath.posix.join(NodePath.posix.dirname(p), nb);
    if (NodeFS.existsSync(NodePath.join(root, target)))
      throw new Error(`rename collision: ${p} -> ${target}`);
    NodeFS.renameSync(NodePath.join(root, p), NodePath.join(root, target));
    renames.push([p, target]);
  }
  const collisions = [...words].map(([t, src]) => [t, [...src]]);
  return { changed, renames, collisions, baked: baked?.names ?? [], leftoverGlyphs };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2];
  if (!root) {
    console.error("usage: node fork/rebrand.mjs <dir>");
    process.exit(2);
  }
  const { changed, renames, collisions, baked, leftoverGlyphs } = rebrandTree(
    NodePath.resolve(root),
  );
  if (leftoverGlyphs.length)
    console.log(
      `T3 glyph left (update T3_GLYPH in fork/rebrand.mjs): ${leftoverGlyphs.join(", ")}`,
    );
  console.log(`rewrote ${changed} files, renamed ${renames.length} paths`);
  if (baked.length) console.log(`kept names baked into binaries: ${baked.join(", ")}`);
  if (collisions.length) {
    console.log(
      `\n${collisions.length} name collisions (distinct upstream names -> same Mangal name in one file; review):`,
    );
    for (const [t, src] of collisions) console.log(`  ${t} <- ${src.join(", ")}`);
  }
}

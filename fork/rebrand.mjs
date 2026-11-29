#!/usr/bin/env node
// Deterministic T3 Code -> Mangal rebrand. Run on a pristine upstream tree:
//   node fork/rebrand.mjs <dir> [--check]
// Rewrites file contents and renames paths in place. Same input -> same output,
// so every upstream sync can rerun it and git merges renamed-vs-renamed trees.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

// Cloudflare serves only third-level names under braio.ai, so every upstream host flattens to one
// label: `nightly.app.t3.codes` -> `nightly-app-mangal.braio.ai`, `t3.codes` -> `mangal.braio.ai`.
const HOST_ZONES = [
  ["t3coderelay.com", "relay-mangal", "braio.ai"],
  ["t3.codes", "mangal", "braio.ai"],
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

// Owner and repo map independently (pingdotgg -> braio-ai, t3code -> mangal), so
// `pingdotgg/t3code` becomes `braio-ai/mangal`: parsers that split owner/name stay consistent.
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
    const leftOk =
      !isAlnum(prev) ||
      afterEscape ||
      urlEncoded ||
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
  for (const re of PROTECT) s = s.replace(re, hide);
  if (baked) s = s.replace(baked, hide);
  for (const [re, to] of REGEX_FORMS) s = s.replace(re, to);
  s = s.replace(EMAIL[0], EMAIL[1]).replace(POSTHOG_KEY[0], POSTHOG_KEY[1]);
  for (const [re, to] of HOST_RES) s = s.replace(re, to);
  for (const [re, to] of LITERAL_RES) s = s.replace(re, (m) => shapeCase(m, to));
  s = s.replace(OWNER[0], OWNER[1]);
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
  return { changed, renames, collisions, baked: baked?.names ?? [] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2];
  if (!root) {
    console.error("usage: node fork/rebrand.mjs <dir>");
    process.exit(2);
  }
  const { changed, renames, collisions, baked } = rebrandTree(NodePath.resolve(root));
  console.log(`rewrote ${changed} files, renamed ${renames.length} paths`);
  if (baked.length) console.log(`kept names baked into binaries: ${baked.join(", ")}`);
  if (collisions.length) {
    console.log(
      `\n${collisions.length} name collisions (distinct upstream names -> same Mangal name in one file; review):`,
    );
    for (const [t, src] of collisions) console.log(`  ${t} <- ${src.join(", ")}`);
  }
}

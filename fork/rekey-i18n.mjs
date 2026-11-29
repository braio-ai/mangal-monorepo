#!/usr/bin/env node
// GT keys messages by a hash of their English text, so rebranding changes keys. Regenerate each
// app's en.json from source and move locale translations to the new key of the same text.
//   node fork/rekey-i18n.mjs <dir>     (needs node_modules installed in <dir>)
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";

const GENERATE = {
  "apps/web": ["node_modules/gt/bin/main.js", "generate"],
  "apps/mobile": ["node_modules/gt/bin/main.js", "generate"],
  "apps/desktop": ["scripts/i18n-generate.mjs"],
};

const readJson = (file) => JSON.parse(NodeFS.readFileSync(file, "utf8"));
const writeJson = (file, value) =>
  NodeFS.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const text = (value) => JSON.stringify(value);

/** Old stale key -> new key, pairing equal texts in catalog order (duplicates keep their order). */
export function rekeyMap(oldCatalog, newCatalog) {
  const added = new Map(); // text -> new keys not in the old catalog, in order
  for (const [key, value] of Object.entries(newCatalog)) {
    if (Object.hasOwn(oldCatalog, key)) continue;
    const list = added.get(text(value)) ?? [];
    list.push(key);
    added.set(text(value), list);
  }
  const map = new Map();
  const unmatched = [];
  for (const [key, value] of Object.entries(oldCatalog)) {
    if (Object.hasOwn(newCatalog, key)) continue;
    const next = added.get(text(value))?.shift();
    if (next === undefined) unmatched.push(key);
    else map.set(key, next);
  }
  return { map, unmatched };
}

function generateSource(root, app, [script, ...args]) {
  const appDir = NodePath.join(root, app);
  const config = readJson(NodePath.join(appDir, "gt.config.json"));
  const tmp = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "rekey-i18n-"));
  try {
    const tmpConfig = NodePath.join(tmp, "gt.config.json");
    writeJson(tmpConfig, {
      ...config,
      locales: [],
      files: { gt: { output: `${tmp}/[locale].json` } },
    });
    const gt = NodeChildProcess.spawnSync(
      process.execPath,
      [script, ...args, "--config", tmpConfig],
      {
        cwd: appDir,
        encoding: "utf8",
      },
    );
    if (gt.status !== 0) throw new Error(`${app}: gt generate failed\n${gt.stdout}${gt.stderr}`);
    return { config, generated: readJson(NodePath.join(tmp, `${config.defaultLocale}.json`)) };
  } finally {
    NodeFS.rmSync(tmp, { recursive: true, force: true });
  }
}

export function rekeyTree(root) {
  const report = [];
  const touched = [];
  for (const [app, command] of Object.entries(GENERATE)) {
    if (!NodeFS.existsSync(NodePath.join(root, app, "gt.config.json"))) continue;
    const { config, generated } = generateSource(root, app, command);
    const catalogDir = NodePath.join(root, app, NodePath.dirname(config.files.gt.output));
    const sourceFile = NodePath.join(catalogDir, `${config.defaultLocale}.json`);
    const { map, unmatched } = rekeyMap(readJson(sourceFile), generated);
    if (map.size === 0 && unmatched.length === 0) continue;
    // Rename keys in place so each catalog keeps its order and the diff stays one line per message.
    const rename = (catalog) =>
      Object.fromEntries(Object.entries(catalog).map(([k, v]) => [map.get(k) ?? k, v]));
    const source = rename(readJson(sourceFile));
    for (const [key, value] of Object.entries(generated)) source[key] = value; // new messages, if any
    writeJson(sourceFile, source);
    touched.push(sourceFile);
    for (const locale of config.locales) {
      const file = NodePath.join(catalogDir, `${locale}.json`);
      writeJson(file, rename(readJson(file)));
      touched.push(file);
    }
    report.push(
      `${app}: rekeyed ${map.size} messages${unmatched.length ? `, ${unmatched.length} without a match` : ""}`,
    );
  }
  // Match the repo's formatter (it lays out JSX entries differently from JSON.stringify).
  if (touched.length > 0) {
    const fmt = NodeChildProcess.spawnSync("pnpm", ["exec", "vp", "fmt", ...touched], {
      cwd: root,
      encoding: "utf8",
    });
    if (fmt.status !== 0) throw new Error(`vp fmt failed\n${fmt.stdout}${fmt.stderr}`);
  }
  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2];
  if (!root) {
    console.error("usage: node fork/rekey-i18n.mjs <dir>");
    process.exit(2);
  }
  for (const line of rekeyTree(NodePath.resolve(root))) console.log(line);
}

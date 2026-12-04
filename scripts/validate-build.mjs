#!/usr/bin/env node
/**
 * Fast, dependency-free validation for a built Astro site.
 *
 * Usage:
 *   node scripts/validate-build.mjs <dist-dir> <base-path>
 *
 * It catches the class of mistakes that only show up after a deploy:
 *   - missing/empty assets referenced by the HTML or CSS
 *   - local URLs that escape the configured base path
 *   - anchors without a matching target id
 *   - missing SEO / social metadata
 *   - a staging build that accidentally allows search indexing
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const [, , distArg = "dist", baseArg = "/"] = process.argv;
const distDir = resolve(distArg);
const base = baseArg === "/" ? "/" : `/${baseArg.replace(/^\/+|\/+$/g, "")}/`;
const siteOrigin = "https://hesamkasaeian.ir";

let failures = 0;

function pass(message) {
  console.log(`  \u2713 ${message}`);
}

function fail(message) {
  failures += 1;
  console.error(`  \u2717 ${message}`);
}

function assert(condition, message) {
  if (condition) pass(message);
  else fail(message);
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function checkFile(rawUrl) {
  const path = rawUrl.split("#")[0].split("?")[0];
  if (!path) return;

  if (!path.startsWith(base)) {
    fail(`URL escapes base ${base}: ${rawUrl}`);
    return;
  }

  let rel = path.slice(base.length);
  if (rel === "" || rel.endsWith("/")) rel += "index.html";

  const file = join(distDir, decodeURIComponent(rel));
  if (!existsSync(file)) {
    fail(`missing file for ${rawUrl} (${relative(distDir, file)})`);
    return;
  }
  if (statSync(file).size === 0) {
    fail(`empty file for ${rawUrl}`);
  }
}

console.log(`\nValidating ${distDir} for base ${base}\n`);

const indexPath = join(distDir, "index.html");
if (!existsSync(indexPath)) {
  console.error(`\u2717 ${indexPath} does not exist`);
  process.exit(1);
}

const html = readFileSync(indexPath, "utf8");
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

/* ---------- document requirements ---------- */

const required = [
  [/<html\b[^>]*\blang="fa"/, 'html lang="fa"'],
  [/<html\b[^>]*\bdir="rtl"/, 'html dir="rtl"'],
  [/<meta\s+name="description"\s+content="[^"]+"/, "meta description"],
  [/<link\s+rel="canonical"\s+href="https:\/\/hesamkasaeian\.ir\/"/, "canonical URL"],
  [/<meta\s+property="og:title"\s+content="[^"]+"/, "og:title"],
  [/<meta\s+property="og:image"\s+content="[^"]+"/, "og:image"],
  [/<script\s+type="application\/ld\+json">/, "JSON-LD"],
  [/<h1\b/, "single h1"],
];

for (const [pattern, label] of required) {
  assert(pattern.test(html), label);
}

/* ---------- asset references ---------- */

const assetUrls = new Set();

for (const match of html.matchAll(/<(img|script|link)\b[^>]*>/gi)) {
  const tag = match[0];
  if (/\brel="canonical"/i.test(tag)) continue;
  const attr = /\b(?:src|href)="([^"]+)"/i.exec(tag);
  if (!attr) continue;

  const raw = attr[1];
  if (!raw || raw.startsWith("#") || raw.startsWith("data:")) continue;
  if (raw.startsWith("mailto:") || raw.startsWith("tel:")) continue;

  if (/^https?:\/\//i.test(raw)) {
    const url = new URL(raw);
    if (url.origin !== siteOrigin) continue;
    assetUrls.add(url.pathname + url.search);
    continue;
  }
  if (raw.startsWith("//")) continue;

  assetUrls.add(raw);
}

for (const raw of assetUrls) checkFile(raw);

/* ---------- CSS url() references ---------- */

const cssFiles = walk(distDir).filter((file) => file.endsWith(".css"));
for (const cssFile of cssFiles) {
  const css = readFileSync(cssFile, "utf8");
  for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
    const raw = match[1].trim().replace(/^['"]|['"]$/g, "");
    if (!raw || raw.startsWith("data:")) continue;
    if (raw.startsWith("/")) checkFile(raw);
  }
}

/* ---------- anchors ---------- */

for (const match of html.matchAll(/href="#([^"]+)"/g)) {
  const id = match[1];
  if (id && !ids.has(id)) fail(`anchor #${id} has no matching id`);
}

/* ---------- environment-specific guarantees ---------- */

if (base !== "/") {
  assert(/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html), "staging noindex meta");
  for (const raw of assetUrls) {
    if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith(base)) {
      fail(`staging asset escapes base ${base}: ${raw}`);
    }
  }
} else {
  assert(!/<meta\s+name="robots"/i.test(html), "production has no noindex meta");
}

/* ---------- result ---------- */

if (failures > 0) {
  console.error(`\nBuild validation failed with ${failures} problem(s).\n`);
  process.exit(1);
}

console.log(`\nBuild validation passed (${assetUrls.size} asset references).\n`);

#!/usr/bin/env node
// Rewrites the ?v=… cache-busting query on local scripts and stylesheets in the HTML
// pages to a short hash of each file's contents, so browsers pick up changes without
// anyone bumping version numbers by hand.
//
//   npm run stamp           update the HTML files in place
//   npm run stamp -- --check exit 1 if any stamp is stale (used by the tests)
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES = ["index.html", "demo/demo.html"];
const REF = /(\b(?:src|href)=")([^"?#:]+)\?v=([^"&#]*)"/g;

const hash = file => createHash("sha1").update(readFileSync(file)).digest("hex").slice(0, 8);

export function stamp(page) {
  const pagePath = resolve(root, page);
  const stale = [];
  const html = readFileSync(pagePath, "utf8").replace(REF, (whole, attr, ref, version) => {
    const target = resolve(dirname(pagePath), ref);
    if (!existsSync(target)) return whole;
    const fresh = hash(target);
    if (fresh !== version) stale.push(`${page}: ${ref} (${version} → ${fresh})`);
    return `${attr}${ref}?v=${fresh}"`;
  });
  return { pagePath, html, stale };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const stale = [];
  for (const page of PAGES) {
    const result = stamp(page);
    stale.push(...result.stale);
    if (!check && result.stale.length) writeFileSync(result.pagePath, result.html);
  }
  if (check && stale.length) {
    console.error(`Stale asset versions, run \`npm run stamp\`:\n  ${stale.join("\n  ")}`);
    process.exit(1);
  }
  console.log(stale.length ? `${check ? "Stale" : "Updated"}: ${stale.length} reference(s)` : "All asset versions are current");
}

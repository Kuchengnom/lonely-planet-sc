/**
 * Check internal links and images in the built site (`dist/`).
 *
 * Catches what the design audit found live: image paths that point at
 * files that do not exist (Lyria hero, Hurston tour stop) and hrefs to
 * pages that were never built. Runs on the build output, so it checks
 * exactly what would be deployed — including the base prefix.
 *
 * Usage:
 *   npm run check:links            # checks ./dist
 *   node scripts/check-links.mjs [dist-dir]
 *
 * Exit code 1 when an internal link or image target is missing.
 * Missing in-page anchors (#hash) are warnings only: the hash
 * navigation has its own scroll-offset history and a missing id
 * should be investigated, not fail the deploy on its own.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BASE = '/lonely-planet-sc';

const ATTR_RE = /(?:href|src|poster)=["']([^"']+)["']/g;
const SRCSET_RE = /srcset=["']([^"']+)["']/g;
const CSS_URL_RE = /url\(\s*["']?([^"')]+)["']?\s*\)/g;
const ID_RE = / id=["']([^"']+)["']/g;

function stripQueryAndHash(url) {
  const withoutHash = url.split('#')[0];
  return withoutHash.split('?')[0];
}

function isExternal(url) {
  return /^(https?:)?\/\//i.test(url) || /^(mailto|tel|javascript|data):/i.test(url);
}

/** Split a raw attribute value into the URL and its #fragment (if any). */
export function splitFragment(url) {
  const hashIndex = url.indexOf('#');
  if (hashIndex === -1) return { path: url, fragment: null };
  return { path: url.slice(0, hashIndex), fragment: url.slice(hashIndex + 1) || null };
}

/**
 * Resolve an internal URL to a file inside dist, or null when the URL
 * should be ignored (external, empty, or fragment-only).
 * Returns { file, kind } where kind is 'page' | 'asset'.
 */
export function resolveInternal(url, pageDir, distDir) {
  if (!url || url.startsWith('#')) return null;
  if (isExternal(url)) return null;
  const { path } = splitFragment(url);
  const clean = stripQueryAndHash(path);
  if (!clean) return null;

  let rel;
  if (clean.startsWith(BASE + '/') || clean === BASE) {
    rel = clean.slice(BASE.length).replace(/^\/+/, '');
  } else if (clean.startsWith('/')) {
    rel = clean.slice(1);
  } else {
    rel = resolve(pageDir, clean).split(sep).join('/');
    const distAbs = resolve(distDir).split(sep).join('/');
    if (!rel.startsWith(distAbs)) return null;
    rel = rel.slice(distAbs.length).replace(/^\/+/, '');
  }

  if (rel === '') return { file: join(distDir, 'index.html'), kind: 'page' };
  if (rel.endsWith('/')) return { file: join(distDir, rel, 'index.html'), kind: 'page' };
  if (/\.[a-z0-9]+$/i.test(rel)) return { file: join(distDir, rel), kind: 'asset' };
  // Extension-less link: a built page (foo/index.html) or a bare file.
  const asIndex = join(distDir, rel, 'index.html');
  if (existsSync(asIndex)) return { file: asIndex, kind: 'page' };
  return { file: join(distDir, `${rel}.html`), kind: 'page' };
}

export function extractRefs(html) {
  const refs = [];
  for (const match of html.matchAll(ATTR_RE)) refs.push(match[1]);
  for (const match of html.matchAll(SRCSET_RE)) {
    for (const candidate of match[1].split(',')) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) refs.push(url);
    }
  }
  return refs;
}

function collectFiles(dir, ext) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, ext));
    else if (entry.isFile() && full.endsWith(ext)) out.push(full);
  }
  return out;
}

function idsIn(html) {
  const ids = new Set();
  for (const match of html.matchAll(ID_RE)) ids.add(decodeURIComponent(match[1]));
  return ids;
}

export function checkDist(distDir) {
  const distAbs = resolve(distDir);
  const pages = collectFiles(distAbs, '.html');
  const broken = [];
  const warnings = [];
  const idCache = new Map();

  const targetIds = (file) => {
    if (!idCache.has(file)) {
      idCache.set(file, existsSync(file) ? idsIn(readFileSync(file, 'utf8')) : new Set());
    }
    return idCache.get(file);
  };

  let checked = 0;
  for (const page of pages) {
    const html = readFileSync(page, 'utf8');
    const pageDir = dirname(page);
    const relPage = page.slice(distAbs.length + 1).split(sep).join('/');
    for (const url of extractRefs(html)) {
      const resolved = resolveInternal(url, pageDir, distAbs);
      if (!resolved) continue;
      checked += 1;
      if (!existsSync(resolved.file) || !statSync(resolved.file).isFile()) {
        broken.push({ page: relPage, url, reason: `target does not exist in dist: ${resolved.file.slice(distAbs.length + 1)}` });
        continue;
      }
      const { fragment } = splitFragment(url);
      if (fragment && resolved.kind === 'page' && !targetIds(resolved.file).has(decodeURIComponent(fragment))) {
        warnings.push({ page: relPage, url, reason: `anchor #${fragment} has no matching id in ${resolved.file.slice(distAbs.length + 1)}` });
      }
    }
  }

  // url(...) references inside built CSS (fonts, background images).
  for (const cssFile of collectFiles(distAbs, '.css')) {
    const css = readFileSync(cssFile, 'utf8');
    const relPage = cssFile.slice(distAbs.length + 1).split(sep).join('/');
    for (const match of css.matchAll(CSS_URL_RE)) {
      const resolved = resolveInternal(match[1], dirname(cssFile), distAbs);
      if (!resolved) continue;
      checked += 1;
      if (!existsSync(resolved.file) || !statSync(resolved.file).isFile()) {
        broken.push({ page: relPage, url: match[1], reason: `target does not exist in dist: ${resolved.file.slice(distAbs.length + 1)}` });
      }
    }
  }

  return { pages: pages.length, checked, broken, warnings };
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const distDir = process.argv[2] ?? 'dist';
  if (!existsSync(distDir)) {
    console.error(`check-links: ${distDir} does not exist — run \`npm run build\` first.`);
    process.exit(1);
  }
  const result = checkDist(distDir);
  for (const item of result.broken) {
    console.error(`BROKEN  ${item.page}\n         ${item.url}\n         ${item.reason}`);
  }
  for (const item of result.warnings) {
    console.warn(`WARNING ${item.page}\n         ${item.url}\n         ${item.reason}`);
  }
  console.log(
    `check-links: ${result.checked} internal references across ${result.pages} pages — ` +
      `${result.broken.length} broken, ${result.warnings.length} anchor warnings.`,
  );
  process.exit(result.broken.length > 0 ? 1 : 0);
}

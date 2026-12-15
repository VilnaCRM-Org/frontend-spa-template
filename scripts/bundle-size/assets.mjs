import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const HASH_SEGMENT = /\.[0-9a-f]{8,}(?=\.[a-z0-9]+$)/i;

function walkJs(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walkJs(full, acc);
    else if (entry.endsWith('.js')) acc.push(full);
  }
  return acc;
}

function normalizeName(file) {
  return basename(file).replace(HASH_SEGMENT, '');
}

/** Collect { name -> {gzip, raw, eager} } for every JS asset in a dist dir. */
export function collectAssets(distDir) {
  const jsRoot = join(distDir, 'static', 'js');
  const asyncRoot = join(jsRoot, 'async');
  const assets = new Map();
  for (const file of walkJs(jsRoot)) {
    const buf = readFileSync(file);
    const name = normalizeName(file);
    const eager = !file.startsWith(asyncRoot + '/') && !file.includes(`${asyncRoot}/`);
    if (assets.has(name)) {
      throw new Error(`bundle-size-report: two JS assets share the name ${name} in ${distDir}`);
    }
    // The default level, which `serve` also compresses with, so the budget scores deployed bytes.
    assets.set(name, { name, raw: buf.length, gzip: gzipSync(buf).length, eager });
  }
  return assets;
}

export function sumGzip(assets, predicate) {
  let total = 0;
  for (const asset of assets.values()) if (predicate(asset)) total += asset.gzip;
  return total;
}

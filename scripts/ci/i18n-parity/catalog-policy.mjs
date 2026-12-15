import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CATALOG_DIR, isPlainObject, relative } from './format.mjs';

const DEFAULT_POLICY = fileURLToPath(
  new URL('../../../config/i18n-catalog-policy.json', import.meta.url)
);

function isInsideScanRoot(scanRoot, entry) {
  const fromRoot = path.relative(scanRoot, path.resolve(scanRoot, entry));
  return (
    fromRoot !== '' &&
    fromRoot !== '..' &&
    !fromRoot.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(fromRoot)
  );
}

/** A second entry for one catalog would silently replace the owners the first one lists. */
function checkDuplicateEntries(policy, scanRoot, violations) {
  const seen = new Set();
  for (const { catalog } of policy.lazyCatalogs) {
    const resolved = path.resolve(scanRoot, catalog);
    if (seen.has(resolved)) {
      violations.push(
        `[lazy-catalog] ${relative(policy.file)} declares "${catalog}" more than once; ` +
          'list every owner in one entry'
      );
    }
    seen.add(resolved);
  }
}

function checkPolicyPaths(policy, catalogs, scanRoot, violations) {
  const found = new Set(catalogs.map((catalog) => path.resolve(catalog.dir)));
  const policyFile = relative(policy.file);
  for (const { catalog, owners } of policy.lazyCatalogs) {
    if (!found.has(path.resolve(scanRoot, catalog))) {
      violations.push(
        `[lazy-catalog] ${policyFile} declares "${catalog}", but no ` +
          `${CATALOG_DIR}/ catalog folder exists there under ${relative(scanRoot)}`
      );
    }
    for (const owner of owners.filter((entry) => !isInsideScanRoot(scanRoot, entry))) {
      violations.push(
        `[lazy-catalog] ${policyFile} lists "${owner}" as an owner of "${catalog}", but an ` +
          `owner must be a file or folder inside ${relative(scanRoot)}`
      );
    }
    const contained = owners.filter((entry) => isInsideScanRoot(scanRoot, entry));
    for (const owner of contained.filter(
      (entry) => !fs.existsSync(path.resolve(scanRoot, entry))
    )) {
      violations.push(
        `[lazy-catalog] ${policyFile} lists "${owner}" as an owner of "${catalog}", but no ` +
          `file or folder exists there under ${relative(scanRoot)}`
      );
    }
  }
}

export function markLazyCatalogs(catalogs, policy, scanRoot, violations) {
  checkDuplicateEntries(policy, scanRoot, violations);
  checkPolicyPaths(policy, catalogs, scanRoot, violations);
  const owners = new Map(
    policy.lazyCatalogs.map((entry) => [
      path.resolve(scanRoot, entry.catalog),
      entry.owners
        .filter((owner) => isInsideScanRoot(scanRoot, owner))
        .map((owner) => path.resolve(scanRoot, owner)),
    ])
  );
  return catalogs.map((catalog) => {
    const owned = owners.get(path.resolve(catalog.dir));
    return { ...catalog, lazy: owned !== undefined, owners: owned ?? [] };
  });
}

function isPathEntry(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function isOwnerList(owners) {
  return Array.isArray(owners) && owners.length > 0 && owners.every(isPathEntry);
}

function isLazyCatalogEntry(entry) {
  return isPlainObject(entry) && isPathEntry(entry.catalog) && isOwnerList(entry.owners);
}

export function loadPolicy() {
  const file = process.env.I18N_CATALOG_POLICY
    ? path.resolve(process.cwd(), process.env.I18N_CATALOG_POLICY)
    : DEFAULT_POLICY;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return { error: `cannot read catalog policy ${relative(file)} — ${error.message}` };
  }
  const lazyCatalogs = isPlainObject(parsed) ? parsed.lazyCatalogs : undefined;
  if (!Array.isArray(lazyCatalogs) || !lazyCatalogs.every(isLazyCatalogEntry)) {
    return {
      error:
        `catalog policy ${relative(file)} must declare "lazyCatalogs" as an array of ` +
        '{ "catalog": <folder>, "owners": [<file or folder>, ...] } entries',
    };
  }
  return { file, lazyCatalogs };
}

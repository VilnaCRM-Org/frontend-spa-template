import path from 'node:path';

import { collectKeyReferences, resolvesKey } from '../i18n-key-scan.mjs';

import { relative, REQUIRED_LOCALES } from './format.mjs';
import { translationsWith } from './merged-catalog.mjs';

function ownsFile(catalog, file) {
  const resolved = path.resolve(file);
  return catalog.owners.some(
    (owner) => resolved === owner || resolved.startsWith(owner + path.sep)
  );
}

function describeUnresolved(reference, absent, foreignCatalogs, policyFile) {
  const site = `${relative(reference.file)}:${reference.line}: "${reference.key}"`;
  const holder = foreignCatalogs.find((catalog) =>
    REQUIRED_LOCALES.some((locale) => resolvesKey(catalog.locales[locale] ?? {}, reference.key))
  );
  if (!holder) return `[undefined-key] ${site} is not defined in ${absent.join(', ')}`;
  return (
    `[lazy-key-scope] ${site} is defined only in the lazy catalog ${relative(holder.dir)}, ` +
    `and ${relative(policyFile)} does not list this file among its owners — only the owning ` +
    'routes register that catalog, so this page would render the raw key'
  );
}

/**
 * Check 4: every statically known translation key resolves in every locale, against the merged
 * catalog plus only the lazy catalogs whose policy owners cover the referencing file. A lazy key
 * exists at runtime only once its route module has registered it, so a call site on an eager
 * surface must resolve from the merged catalog alone.
 */
export function checkCallSites(scanRoot, merged, catalogs, policyFile, violations) {
  const lazy = catalogs.filter((catalog) => catalog.lazy);
  const namespaces = new Set();
  for (const translation of translationsWith(merged, lazy).values()) {
    for (const key of Object.keys(translation)) namespaces.add(key);
  }
  const scopes = new Map();
  const references = collectKeyReferences(scanRoot, namespaces);
  for (const reference of references) {
    const owned = lazy.filter((catalog) => ownsFile(catalog, reference.file));
    const scope = owned.map((catalog) => catalog.dir).join('\n');
    if (!scopes.has(scope)) scopes.set(scope, translationsWith(merged, owned));
    const translations = scopes.get(scope);
    const absent = REQUIRED_LOCALES.filter(
      (locale) => !resolvesKey(translations.get(locale), reference.key)
    );
    if (absent.length === 0) continue;
    const foreign = lazy.filter((catalog) => !owned.includes(catalog));
    violations.push(describeUnresolved(reference, absent, foreign, policyFile));
  }
  return references.length;
}

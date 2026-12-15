const STICKY_MARKER = '<!-- bundle-size-report -->';

export function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function signedKb(delta) {
  if (delta === 0) return '—';
  const sign = delta > 0 ? '+' : '−';
  return `${sign}${(Math.abs(delta) / 1024).toFixed(1)} KB`;
}

function renderRow(label, head, base, extra = '') {
  return `| ${label} | ${kb(head)} | ${base ? kb(base) : '—'} | ${signedKb(head - base)}${extra} |`;
}

export function renderMarkdown({ rows, head, base, budgets, hasBase }) {
  const lines = [
    STICKY_MARKER,
    '## 📦 Bundle size report',
    '',
    hasBase ? 'Gzip transfer sizes vs `main`.' : 'Gzip transfer sizes (no base build to diff).',
    '',
    '| Chunk | Head (gzip) | Base (gzip) | Δ |',
    '| :-- | --: | --: | --: |',
  ];
  const entryBudget = budgets.maxInitialEntrypointBytes;
  const entryFlag = head.entryGzip > entryBudget ? ' ❌' : ' ✅';
  lines.push(
    renderRow(
      `**Initial entrypoint** (budget ${kb(entryBudget)})`,
      head.entryGzip,
      base ? base.entryGzip : 0,
      entryFlag
    )
  );
  const assetBudget = budgets.maxAssetBytes;
  const renderNamed = (row) => {
    const flag = row.head > assetBudget ? ' ❌' : '';
    const tag = row.status === 'new' ? ' 🆕' : row.status === 'removed' ? ' 🗑️' : '';
    lines.push(renderRow(`&nbsp;&nbsp;\`${row.name}\`${tag}`, row.head, row.base, flag));
  };
  rows.eagerNamed.forEach(renderNamed);
  if (rows.otherEager.count > 0) {
    lines.push(
      renderRow(
        `&nbsp;&nbsp;_other eager chunks (${rows.otherEager.count})_`,
        rows.otherEager.head,
        rows.otherEager.base
      )
    );
  }
  if (rows.asyncNamed.length > 0 || rows.otherAsync.count > 0) {
    lines.push('| **Async chunks** (not in entrypoint) | | | |');
  }
  rows.asyncNamed.forEach(renderNamed);
  if (rows.otherAsync.count > 0) {
    lines.push(
      renderRow(
        `_other async chunks (${rows.otherAsync.count})_`,
        rows.otherAsync.head,
        rows.otherAsync.base
      )
    );
  }
  lines.push(renderRow('**Total JS**', head.totalGzip, base ? base.totalGzip : 0));
  lines.push('', `Per-asset gzip budget: **${kb(budgets.maxAssetBytes)}**.`, '');
  if (head.breaches.length > 0) {
    lines.push('> [!CAUTION]', '> Budget breached:');
    for (const breach of head.breaches) lines.push(`> - ${breach}`);
  } else {
    lines.push('> [!NOTE]', '> All gzip budgets satisfied.');
  }
  lines.push('', '<sub>Source of truth: `config/performance-budget.json` · issue #117</sub>');
  return lines.join('\n');
}

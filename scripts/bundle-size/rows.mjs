const NUMERIC_CHUNK = /^\d+\.js$/;

function emptyBucket() {
  return { head: 0, base: 0, count: 0 };
}

function statusOf(head, base) {
  if (!base) return 'new';
  return head ? 'changed' : 'removed';
}

function namedRow(name, head, base) {
  return {
    name,
    head: head?.gzip ?? 0,
    base: base?.gzip ?? 0,
    eager: (head ?? base).eager,
    status: statusOf(head, base),
  };
}

// Classify each side by its OWN eager/async location. A chunk can move between the
// entrypoint and async between builds; reusing the head flag for the base value would
// add that base size to the wrong bucket and corrupt the entrypoint delta.
function addNumericChunk(buckets, head, base) {
  const bucketOf = (asset) => (asset.eager ? buckets.otherEager : buckets.otherAsync);
  if (head) bucketOf(head).head += head.gzip;
  if (base) bucketOf(base).base += base.gzip;
  for (const bucket of new Set([head, base].filter(Boolean).map(bucketOf))) bucket.count += 1;
}

/**
 * Build per-named-chunk rows and aggregate the unstable numeric-id chunks,
 * split by eager vs async so the entrypoint total reconciles with its rows and
 * a numeric *eager* vendor chunk is never mislabelled as async.
 */
export default function buildRows(head, base) {
  const names = [...new Set([...head.keys(), ...base.keys()])];
  const buckets = { otherEager: emptyBucket(), otherAsync: emptyBucket() };
  names
    .filter((name) => NUMERIC_CHUNK.test(name))
    .forEach((name) => addNumericChunk(buckets, head.get(name), base.get(name)));

  const named = names
    .filter((name) => !NUMERIC_CHUNK.test(name))
    .map((name) => namedRow(name, head.get(name), base.get(name)))
    .sort((a, b) => b.head - a.head);

  return {
    eagerNamed: named.filter((row) => row.eager),
    asyncNamed: named.filter((row) => !row.eager),
    ...buckets,
  };
}

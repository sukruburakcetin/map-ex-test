/** Build an exact display predicate from confirmed ArcGIS IDs. No source geometry changes. */
export function pointCloudFocusExpression(ids: readonly number[]): string | undefined {
  const sorted = Array.from(new Set(ids.filter(id => Number.isSafeInteger(id) && id >= 0))).sort((a, b) => a - b);
  if (!sorted.length) return undefined;
  const predicates: string[] = [];
  let singles: number[] = [];
  const flushSingles = () => {
    if (singles.length) predicates.push('ObjectID IN (' + singles.join(',') + ')');
    singles = [];
  };
  for (let i = 0; i < sorted.length;) {
    const first = sorted[i++];
    let last = first;
    while (i < sorted.length && sorted[i] === last + 1) last = sorted[i++];
    if (last > first) predicates.push(`ObjectID BETWEEN ${first} AND ${last}`);
    else {
      singles.push(first);
      if (singles.length === 500) flushSingles();
    }
  }
  flushSingles();
  return predicates.join(' OR ');
}

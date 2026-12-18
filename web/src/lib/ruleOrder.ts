// The order of the security rules table; no imports so the Node tests can load it.

/**
 * The rules in the order of `ids`, an order moved on this page that the server may not have
 * yet, else by position. Rules that `ids` does not name (added since) come last.
 */
export function inRuleOrder<T extends { id: number; position: number }>(rules: T[], ids: number[] | null): T[] {
  const place = new Map(ids?.map((id, i) => [id, i]));
  const at = (r: T) => place.get(r.id) ?? place.size;
  return [...rules].sort((a, b) => at(a) - at(b) || a.position - b.position);
}

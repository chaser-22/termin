// Several services in one visit are done back to back by the same person, so the
// rest of the app can treat them as one longer service.

export const MAX_SERVICES = 4;

type Priced = { name: string; durationMinutes: number; priceCents: number | null };

/** "A + B", with lengths and prices added up. The first keeps its id and the rest of its details. */
export function combineServices<S extends Priced>(list: S[]): S {
  const [first, ...rest] = list;
  if (rest.length === 0) return first;
  return {
    ...first,
    name: list.map((s) => s.name).join(" + "),
    durationMinutes: list.reduce((sum, s) => sum + s.durationMinutes, 0),
    // One price on request means no total can be promised
    priceCents: list.reduce<number | null>((sum, s) => (sum === null || s.priceCents === null ? null : sum + s.priceCents), 0),
  };
}

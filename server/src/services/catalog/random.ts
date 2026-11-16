/**
 * Pick one item at random. The index is always within 0..length-1.
 * (The original 2022 project computed `random * length - 1`, which could yield -1.)
 */
export function pickRandom<T>(items: readonly T[], rng: () => number = Math.random): T | undefined {
  if (items.length === 0) return undefined;
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

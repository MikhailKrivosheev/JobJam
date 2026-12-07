/** Adds comma-separated entries, trimmed and without case-insensitive duplicates, up to `max`. */
export function addChips(
  list: readonly string[],
  text: string,
  { max, maxLength }: { max: number; maxLength: number },
): string[] {
  const next = [...list];
  const seen = new Set(list.map((item) => item.toLocaleLowerCase()));
  for (const part of text.split(',')) {
    const item = part.trim().slice(0, maxLength);
    if (!item || seen.has(item.toLocaleLowerCase()) || next.length >= max) continue;
    seen.add(item.toLocaleLowerCase());
    next.push(item);
  }
  return next;
}

export function toggleItem<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** After removing item `index`, the chip that takes its place (or the one before), else the field. */
export function focusAfterRemoval(index: number, remaining: number): number | 'input' {
  return remaining === 0 ? 'input' : Math.min(index, remaining - 1);
}

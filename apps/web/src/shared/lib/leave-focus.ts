/** Where focus goes when a card leaves the open tab and takes the focused control with it. */
export interface PendingFocus {
  leaving: string;
  next: string | null;
}

export function planLeave(order: readonly string[], id: string): PendingFocus {
  const index = order.indexOf(id);
  const next = index < 0 ? undefined : (order[index + 1] ?? order[index - 1]);
  return { leaving: id, next: next ?? null };
}

/** A failed mark brings the card back: a pending move would later steal focus on another change. */
export function cancelLeave(pending: PendingFocus | null, id: string): PendingFocus | null {
  return pending?.leaving === id ? null : pending;
}

/** The pending move once the card is gone from the list, or null while it is still there. */
export function settleLeave(
  pending: PendingFocus | null,
  order: readonly string[],
): { next: string | null } | null {
  if (!pending || order.includes(pending.leaving)) return null;
  return { next: pending.next };
}

/** The closest card after `id` (then before it) that is still on screen. */
export function nearestAvailable(
  order: readonly string[],
  id: string,
  isAvailable: (id: string) => boolean,
): string | null {
  const index = order.indexOf(id);
  if (index < 0) return null;
  const candidates = [...order.slice(index + 1), ...order.slice(0, index).reverse()];
  return candidates.find(isAvailable) ?? null;
}

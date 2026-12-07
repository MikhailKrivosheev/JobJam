function firstLetter(word: string): string {
  return Array.from(word)[0] ?? '';
}

/** Up to two letters: first + last word of the name, else the start of the e-mail's local part. */
export function getInitials(name: string | null | undefined, email?: string | null): string {
  const words = (name ?? '').split(/[\s\-_.]+/u).filter((word) => /\p{L}|\p{N}/u.test(word));
  if (words.length > 0) {
    const first = firstLetter(words[0] ?? '');
    const last = words.length > 1 ? firstLetter(words[words.length - 1] ?? '') : '';
    return (first + last).toLocaleUpperCase();
  }
  const local = (email ?? '').split('@')[0] ?? '';
  const letter = Array.from(local).find((char) => /\p{L}|\p{N}/u.test(char));
  return letter ? letter.toLocaleUpperCase() : '?';
}

/** Stable index for a string, so the same company always gets the same fallback color. */
export function hashToIndex(value: string, size: number): number {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return size > 0 ? hash % size : 0;
}

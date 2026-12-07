/** Parsed http(s) URL, or null: links from external data must never become `javascript:` hrefs. */
export function safeExternalUrl(value: string): URL | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch (error) {
    if (error instanceof TypeError) return null;
    throw error;
  }
  return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
}

/** Image sources we render: same-origin paths or http(s) URLs. */
export function isSafeImageSrc(value: string): boolean {
  // Browsers read `/\host` like `//host`, a foreign origin.
  return /^\/(?![/\\])/.test(value) || safeExternalUrl(value) !== null;
}

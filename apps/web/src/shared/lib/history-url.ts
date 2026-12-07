/** Native history updates are synced into useSearchParams by Next without a server round trip. */
export function navigateSearch(
  pathname: string,
  params: URLSearchParams,
  mode: 'push' | 'replace',
) {
  const search = params.toString();
  const url = search ? `${pathname}?${search}` : pathname;
  if (mode === 'push') window.history.pushState(null, '', url);
  else window.history.replaceState(null, '', url);
}

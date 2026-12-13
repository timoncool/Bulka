// Shared short links are bare Nano IDs (?J01s5i1J0200), not key=value
// parameters. Retain the existing length range for legacy links.
export function trackQuery(search) {
  for (const part of search.replace(/^\?/, '').split('&')) {
    if (/^[A-Za-z0-9_-]{8,20}$/.test(part)) return part;
  }
  return null;
}

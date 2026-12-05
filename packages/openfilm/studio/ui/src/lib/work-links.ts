/**
 * A work's page on deducia.com, for its link and for sharing it: by the entry the Community lists it under. The
 * site keeps these addresses whatever else it changes (internal/community-contribution-lifecycle.md §11).
 */
export function workUrl(entry: string): string {
  const colon = entry.indexOf(':');
  const kind = entry.slice(0, colon);
  const path = entry.slice(colon + 1).split('/').map(encodeURIComponent).join('/');
  if (kind === 'example') return `https://deducia.com/films/${path}`;
  if (kind === 'pack') return `https://deducia.com/packs/${path}`;
  if (kind === 'tutorial') return `https://deducia.com/tutorials/${path}`;
  if (kind === 'skill') return `https://deducia.com/skills/${path}`;
  if (kind === 'user') return `https://deducia.com/@${path}`;
  return 'https://deducia.com/';
}

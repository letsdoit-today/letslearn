const BOOKMARK_KEY = 'ld:bookmarks:v1';
const RECENT_KEY = 'ld:recent:v1';
const RECENT_LIMIT = 10;

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // 存储不可用（隐私模式 / 配额已满）时静默降级，不阻塞页面
  }
}

export function getBookmarks(): string[] {
  return readList(BOOKMARK_KEY);
}

export function isBookmarked(slug: string): boolean {
  return getBookmarks().includes(slug);
}

export function toggleBookmark(slug: string): boolean {
  const list = getBookmarks();
  const next = list.includes(slug) ? list.filter((item) => item !== slug) : [slug, ...list];
  writeList(BOOKMARK_KEY, next);
  return next.includes(slug);
}

export function getRecent(): string[] {
  return readList(RECENT_KEY);
}

export function pushRecent(slug: string): string[] {
  const next = [slug, ...getRecent().filter((item) => item !== slug)].slice(0, RECENT_LIMIT);
  writeList(RECENT_KEY, next);
  return next;
}
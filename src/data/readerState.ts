// Reader state: saved entries and reading progress. Pure functions over a plain object, so they are unit-testable
// and never touch the DOM. Persistence (localStorage) lives in src/v2/reader.ts. Nothing here leaves the browser.

export interface ReaderState {
  /** Article ids the reader saved, newest first. */
  bookmarks: string[];
  /** Article id -> time of the most recent visit (ms since epoch). */
  visits: Record<string, number>;
  /** Most recently read article ids, newest first (no duplicates). */
  recent: string[];
  /** Spoiler sections the reader chose to reveal, as "articleId#sectionId". */
  revealed: string[];
}

export const RECENT_LIMIT = 8;
export const EMPTY_READER: ReaderState = Object.freeze({ bookmarks: [], visits: {}, recent: [], revealed: [] }) as ReaderState;

const isId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v);
const isSectionKey = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,80}#[a-z0-9-]{1,80}$/.test(v);

/** Reads whatever was stored, tolerating corrupt, hand-edited or older data. Unknown ids are kept (a build may add them later). */
export function parseReaderState(raw: string | null | undefined): ReaderState {
  if (!raw) return EMPTY_READER;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return EMPTY_READER; }
  if (!data || typeof data !== 'object') return EMPTY_READER;
  const d = data as Record<string, unknown>;
  const bookmarks = Array.isArray(d.bookmarks) ? [...new Set(d.bookmarks.filter(isId))] : [];
  const visits: Record<string, number> = {};
  if (d.visits && typeof d.visits === 'object') {
    for (const [id, t] of Object.entries(d.visits as Record<string, unknown>)) {
      if (isId(id) && typeof t === 'number' && Number.isFinite(t)) visits[id] = t;
    }
  }
  const recent = Array.isArray(d.recent) ? [...new Set(d.recent.filter(isId))].slice(0, RECENT_LIMIT) : [];
  const revealed = Array.isArray(d.revealed) ? [...new Set(d.revealed.filter(isSectionKey))] : [];
  return { bookmarks, visits, recent, revealed };
}

export const serializeReaderState = (s: ReaderState): string => JSON.stringify(s);

export const isBookmarked = (s: ReaderState, id: string): boolean => s.bookmarks.includes(id);

export function toggleBookmark(s: ReaderState, id: string): ReaderState {
  return isBookmarked(s, id)
    ? { ...s, bookmarks: s.bookmarks.filter((b) => b !== id) }
    : { ...s, bookmarks: [id, ...s.bookmarks] };
}

export const spoilerKey = (articleId: string, sectionId: string): string => `${articleId}#${sectionId}`;

export function setRevealed(s: ReaderState, key: string, on: boolean): ReaderState {
  const has = s.revealed.includes(key);
  if (on === has) return s;
  return { ...s, revealed: on ? [...s.revealed, key] : s.revealed.filter((k) => k !== key) };
}

export function recordVisit(s: ReaderState, id: string, now: number): ReaderState {
  return { ...s, visits: { ...s.visits, [id]: now }, recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, RECENT_LIMIT) };
}

export interface Progress { explored: number; total: number; percent: number }

/** Progress counts only entries that exist in this build, so ids from another build never inflate it. */
export function progressOf(s: ReaderState, validIds: string[]): Progress {
  const valid = new Set(validIds);
  const explored = Object.keys(s.visits).filter((id) => valid.has(id)).length;
  const total = valid.size;
  return { explored, total, percent: total === 0 ? 0 : Math.round((explored / total) * 100) };
}

/** A random entry the reader has not opened yet, or any entry once they have seen them all. */
export function surpriseId(s: ReaderState, validIds: string[], random: () => number = Math.random): string | undefined {
  if (validIds.length === 0) return undefined;
  const unseen = validIds.filter((id) => !(id in s.visits));
  const pool = unseen.length > 0 ? unseen : validIds;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

/** Per-group tallies, e.g. { peoples: { explored: 3, total: 10 } }. */
export function progressByGroup(s: ReaderState, entries: { id: string; group: string }[]): Record<string, Progress> {
  const out: Record<string, Progress> = {};
  for (const { id, group } of entries) {
    const p = (out[group] ??= { explored: 0, total: 0, percent: 0 });
    p.total += 1;
    if (id in s.visits) p.explored += 1;
  }
  for (const p of Object.values(out)) p.percent = p.total === 0 ? 0 : Math.round((p.explored / p.total) * 100);
  return out;
}

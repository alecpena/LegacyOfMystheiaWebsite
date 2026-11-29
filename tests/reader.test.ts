import { describe, expect, it } from 'vitest';
import {
  EMPTY_READER, RECENT_LIMIT, isBookmarked, parseReaderState, progressByGroup, progressOf, recordVisit,
  serializeReaderState, surpriseId, toggleBookmark,
} from '../src/data/readerState';

describe('reader state', () => {
  it('toggles bookmarks, newest first, without mutating', () => {
    const a = toggleBookmark(EMPTY_READER, 'kalaia');
    const b = toggleBookmark(a, 'humans');
    expect(b.bookmarks).toEqual(['humans', 'kalaia']);
    expect(isBookmarked(b, 'kalaia')).toBe(true);
    expect(toggleBookmark(b, 'kalaia').bookmarks).toEqual(['humans']);
    expect(EMPTY_READER.bookmarks).toEqual([]);
  });

  it('records visits and keeps a de-duplicated, capped recent list', () => {
    let s = EMPTY_READER;
    for (let i = 0; i < RECENT_LIMIT + 3; i++) s = recordVisit(s, `entry-${i}`, i);
    s = recordVisit(s, 'entry-5', 99);
    expect(s.recent[0]).toBe('entry-5');
    expect(s.recent.filter((r) => r === 'entry-5')).toHaveLength(1);
    expect(s.recent).toHaveLength(RECENT_LIMIT);
    expect(s.visits['entry-5']).toBe(99);
    expect(Object.keys(s.visits)).toHaveLength(RECENT_LIMIT + 3);
  });

  it('round-trips through JSON', () => {
    const s = recordVisit(toggleBookmark(EMPTY_READER, 'ambrosia'), 'kalaia', 5);
    expect(parseReaderState(serializeReaderState(s))).toEqual(s);
  });

  it('survives missing, corrupt and hostile stored data', () => {
    expect(parseReaderState(null)).toEqual(EMPTY_READER);
    expect(parseReaderState('')).toEqual(EMPTY_READER);
    expect(parseReaderState('{not json')).toEqual(EMPTY_READER);
    expect(parseReaderState('[1,2]')).toEqual(EMPTY_READER);
    const s = parseReaderState(JSON.stringify({
      bookmarks: ['ok-id', 7, '<script>', 'ok-id', null],
      visits: { good: 3, bad: 'x', '<b>': 1, nan: null },
      recent: ['a', 'a', 5, 'b'],
    }));
    expect(s.bookmarks).toEqual(['ok-id']);
    expect(s.visits).toEqual({ good: 3 });
    expect(s.recent).toEqual(['a', 'b']);
  });

  it('counts progress only over entries in this build', () => {
    let s = EMPTY_READER;
    s = recordVisit(s, 'kalaia', 1);
    s = recordVisit(s, 'from-another-build', 2);
    expect(progressOf(s, ['kalaia', 'humans', 'ambrosia', 'nectar'])).toEqual({ explored: 1, total: 4, percent: 25 });
    expect(progressOf(EMPTY_READER, [])).toEqual({ explored: 0, total: 0, percent: 0 });
  });

  it('tallies progress per group', () => {
    const s = recordVisit(EMPTY_READER, 'kalaia', 1);
    const g = progressByGroup(s, [{ id: 'kalaia', group: 'peoples' }, { id: 'humans', group: 'peoples' }, { id: 'ambrosia', group: 'arts' }]);
    expect(g.peoples).toEqual({ explored: 1, total: 2, percent: 50 });
    expect(g.arts).toEqual({ explored: 0, total: 1, percent: 0 });
  });

  it('suggests an unread entry, and any entry once all are read', () => {
    const ids = ['a', 'b', 'c'];
    let s = recordVisit(recordVisit(EMPTY_READER, 'a', 1), 'b', 2);
    expect(surpriseId(s, ids, () => 0)).toBe('c');
    expect(surpriseId(s, ids, () => 0.99)).toBe('c');
    s = recordVisit(s, 'c', 3);
    expect(ids).toContain(surpriseId(s, ids, () => 0.5));
    expect(surpriseId(s, [], () => 0)).toBeUndefined();
  });
});

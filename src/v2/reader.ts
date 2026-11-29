// Persists reader state (saved entries, reading progress) in this browser's localStorage and exposes it to React.
// Storage can be missing or throw (private windows, blocked site data), so every access is guarded and the site
// works the same without it: state then lasts for the page session only.

import { useSyncExternalStore } from 'react';
import { EMPTY_READER, parseReaderState, recordVisit, serializeReaderState, setRevealed, toggleBookmark, type ReaderState } from '../data/readerState';

export const READER_KEY = 'mystheia.reader.v1';

let state: ReaderState = EMPTY_READER;
let loaded = false;
const listeners = new Set<() => void>();

function load(): void {
  if (loaded) return;
  loaded = true;
  try { state = parseReaderState(window.localStorage.getItem(READER_KEY)); } catch { state = EMPTY_READER; }
  // Keep several open tabs in step.
  try {
    window.addEventListener('storage', (e) => {
      if (e.key !== READER_KEY) return;
      state = parseReaderState(e.newValue);
      listeners.forEach((l) => l());
    });
  } catch { /* no window events: ignore */ }
}

function commit(next: ReaderState): void {
  state = next;
  try { window.localStorage.setItem(READER_KEY, serializeReaderState(next)); } catch { /* keep in memory */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void): (() => void) => { load(); listeners.add(l); return () => { listeners.delete(l); }; };
const getSnapshot = (): ReaderState => { load(); return state; };

export const reader = {
  get: getSnapshot,
  toggleBookmark: (id: string) => commit(toggleBookmark(getSnapshot(), id)),
  setRevealed: (key: string, on: boolean) => commit(setRevealed(getSnapshot(), key, on)),
  visit: (id: string) => commit(recordVisit(getSnapshot(), id, Date.now())),
  clear: () => commit(EMPTY_READER),
};

export const useReader = (): ReaderState => useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_READER);

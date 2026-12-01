// Drafts kept in the browser (localStorage) so that unsaved work survives a
// closed tab, a reload or a crash. Storage may be unavailable (private mode,
// blocked site data, full quota): every access is guarded and simply does
// nothing in that case.

const KEY_PREFIX = 'dokkan-card-maker:draft:';

export interface StoredDraft<T> {
  /** Time of the last save (ms since epoch) */
  savedAt: number;
  data: T;
}

/**
 * Returns the draft saved under this key, or null when there is none, when it
 * can't be read or when it is older than maxAgeMs (it is then removed).
 */
export function loadDraft<T>(key: string, maxAgeMs: number): StoredDraft<T> | null {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + key);
    if (!raw) return null;

    const draft = JSON.parse(raw) as StoredDraft<T>;
    if (typeof draft?.savedAt !== 'number' || Date.now() - draft.savedAt > maxAgeMs) {
      clearDraft(key);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function saveDraft<T>(key: string, data: T): void {
  try {
    const draft: StoredDraft<T> = { savedAt: Date.now(), data };
    localStorage.setItem(KEY_PREFIX + key, JSON.stringify(draft));
  } catch {
    // Storage unavailable or full: the draft is just not kept
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(KEY_PREFIX + key);
  } catch {
    // Storage unavailable: nothing to remove
  }
}

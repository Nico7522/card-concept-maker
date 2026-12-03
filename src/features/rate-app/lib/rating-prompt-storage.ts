// Remembers in the browser (localStorage), per account, whether the rating
// prompt must stay hidden: for good once a rating is sent, for a few days after
// "Not now". Storage may be unavailable (private mode, blocked site data): every
// access is guarded, and the Firestore check (RatingApiService.hasRated) still
// prevents asking an account that already rated.

const KEY_PREFIX = 'dokkan-card-maker:rating-prompt:';

// How long "Not now" hides the prompt
const SNOOZE_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

type StoredRatingPrompt =
  | { status: 'sent' }
  | { status: 'snoozed'; until: number };

/** Whether the prompt must stay hidden for this account */
export function isRatingPromptHidden(uid: string): boolean {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + uid);
    if (!raw) return false;

    const stored = JSON.parse(raw) as StoredRatingPrompt;
    if (stored?.status === 'sent') return true;
    if (stored?.status === 'snoozed' && typeof stored.until === 'number') {
      return Date.now() < stored.until;
    }
    return false;
  } catch {
    return false;
  }
}

/** The account rated the site: never ask again */
export function rememberRatingSent(uid: string): void {
  store(uid, { status: 'sent' });
}

/** "Not now", close button or Escape: ask again in a few days */
export function snoozeRatingPrompt(uid: string): void {
  store(uid, { status: 'snoozed', until: Date.now() + SNOOZE_DURATION_MS });
}

function store(uid: string, value: StoredRatingPrompt): void {
  try {
    localStorage.setItem(KEY_PREFIX + uid, JSON.stringify(value));
  } catch {
    // Storage unavailable or full: the prompt may just be shown again
  }
}

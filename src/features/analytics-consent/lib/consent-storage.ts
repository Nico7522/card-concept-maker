// Remembers in the browser (localStorage) the choice about audience measurement
// (Google Analytics). The choice is asked again after 6 months, as the CNIL
// recommends. Storage may be unavailable (private mode, blocked site data):
// every access is guarded, and without a stored choice nothing is measured.

const KEY = 'dokkan-card-maker:analytics-consent';

// How long a choice (accept or refuse) is kept before asking again
const CHOICE_DURATION_MS = 182 * 24 * 60 * 60 * 1000;

export type ConsentChoice = 'granted' | 'denied';

interface StoredConsent {
  choice: ConsentChoice;
  date: number;
}

/** The choice made less than 6 months ago, null if none */
export function readConsentChoice(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;

    const stored = JSON.parse(raw) as StoredConsent;
    const isValid =
      (stored?.choice === 'granted' || stored?.choice === 'denied') &&
      typeof stored.date === 'number' &&
      Date.now() - stored.date < CHOICE_DURATION_MS;
    return isValid ? stored.choice : null;
  } catch {
    return null;
  }
}

export function storeConsentChoice(choice: ConsentChoice): void {
  try {
    const value: StoredConsent = { choice, date: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage unavailable or full: the banner will just be shown again
  }
}

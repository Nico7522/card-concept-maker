import { Card } from '~/src/entities/card';

export interface CardDate {
  /** Shown to the user, in English like the rest of the site (e.g. "3 Mar 2026") */
  label: string;
  /** For the <time datetime> attribute */
  iso: string;
}

export interface CardDates {
  created: CardDate | null;
  // Only when it is not the same day as the creation: saving a new card also
  // saves its artwork a few seconds later, which is not a real update
  updated: CardDate | null;
}

function toCardDate(value: Card['createdAt']): CardDate | null {
  // Firestore Timestamp; missing on a card that has never been dated
  if (!value || typeof value.toDate !== 'function') return null;
  const date = value.toDate();
  return {
    // Intl (browser) rather than DatePipe, whose code would be added to the
    // initial bundle
    label: date.toLocaleDateString('en-GB', { dateStyle: 'medium' }),
    iso: date.toISOString(),
  };
}

/** Creation and last update dates of a card, ready to display */
export function formatCardDates(card: Card): CardDates {
  const created = toCardDate(card.createdAt);
  const updated = toCardDate(card.updatedAt);
  return {
    created,
    updated: updated && updated.label !== created?.label ? updated : null,
  };
}

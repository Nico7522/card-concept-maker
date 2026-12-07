import { Router } from '@angular/router';

// Navigation state set after creating or updating a card, so that the card
// page asks for a rating. Read during the navigation only: unlike
// history.state, it is not kept when the page is reloaded.
export const ASK_RATING_STATE = { askRating: true } as const;

/**
 * Whether the navigation that is opening the page asked for a rating.
 * Call it while the page is created (e.g. in its constructor).
 */
export function isRatingAsked(router: Router): boolean {
  return router.currentNavigation()?.extras.state?.['askRating'] === true;
}

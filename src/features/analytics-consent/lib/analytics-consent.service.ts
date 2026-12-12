import { computed, Injectable, signal } from '@angular/core';
import {
  ConsentChoice,
  readConsentChoice,
  storeConsentChoice,
} from './consent-storage';
import { deleteAnalyticsCookies } from './delete-analytics-cookies';

/**
 * Consent to audience measurement (Google Analytics). Analytics is only
 * started once `choice` is 'granted' (see app.config.ts): until the visitor
 * answers, and after a refusal, nothing is measured and no Analytics cookie is
 * set.
 */
@Injectable({
  providedIn: 'root',
})
export class AnalyticsConsentService {
  readonly #choice = signal<ConsentChoice | null>(readConsentChoice());
  readonly choice = this.#choice.asReadonly();

  // The banner is shown when there is no choice yet, or when the visitor
  // opens the cookie settings to change it
  readonly #isSettingsOpen = signal(false);
  readonly isBannerVisible = computed(
    () => this.#choice() === null || this.#isSettingsOpen(),
  );

  accept(): void {
    this.#save('granted');
  }

  refuse(): void {
    const wasGranted = this.#choice() === 'granted';
    this.#save('denied');
    deleteAnalyticsCookies();
    // Analytics can't be stopped once started: reloading the page is the
    // only way to be sure nothing more is sent
    if (wasGranted) location.reload();
  }

  /** Shows the banner again to change the choice */
  openSettings(): void {
    this.#isSettingsOpen.set(true);
  }

  #save(choice: ConsentChoice): void {
    storeConsentChoice(choice);
    this.#choice.set(choice);
    this.#isSettingsOpen.set(false);
  }
}

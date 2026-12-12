import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsConsentService } from '../../lib/analytics-consent.service';

/**
 * Asks for the consent to audience measurement. "Refuse" is as visible and
 * as easy as "Accept", as the CNIL requires.
 */
@Component({
  selector: 'app-consent-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (consent.isBannerVisible()) {
      <section class="dokkan-panel consent-banner" role="region" aria-labelledby="consent-banner-title">
        <div class="flex flex-col gap-1 min-w-0">
          <p id="consent-banner-title" class="consent-banner__title">Audience measurement</p>
          <p class="text-sm text-[#d8c3a0]">
            Can we use Google Analytics to see how the site is used? It sets
            cookies and shares usage data with Google. Nothing is measured if
            you refuse.
            <a routerLink="/privacy" class="underline hover:text-white">Learn more</a>
          </p>
        </div>
        <div class="flex gap-3 shrink-0">
          <button type="button" class="dokkan-btn" (click)="consent.refuse()">Refuse</button>
          <button type="button" class="dokkan-btn" (click)="consent.accept()">Accept</button>
        </div>
      </section>
    }
  `,
  styles: `
    .consent-banner {
      position: fixed;
      left: 1rem;
      right: 1rem;
      bottom: 1rem;
      z-index: 50;
      max-width: 48rem;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding: 1rem 1.25rem;
      border-left: 3px solid var(--logo-yellow);
    }
    .consent-banner__title {
      font-family: var(--font-logo);
      color: var(--logo-yellow);
    }
  `,
})
export class ConsentBannerComponent {
  readonly consent = inject(AnalyticsConsentService);
}

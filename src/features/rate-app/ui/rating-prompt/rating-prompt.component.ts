import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { heroStar, heroXMark } from '@ng-icons/heroicons/outline';
import { heroStarSolid } from '@ng-icons/heroicons/solid';

import { ErrorToastService } from '~/src/shared/api';
import { RatingApiService } from '../../api/rating-api.service';
import { RATING_MESSAGE_MAX_LENGTH, RatingStars } from '../../model/rating';

// How long the thank-you message stays before the prompt closes
const THANKS_DURATION_MS = 3000;

/** Why the prompt closed: rating sent, or "Not now" / close button / Escape */
export type RatingPromptCloseReason = 'sent' | 'dismissed';

/**
 * Small window at the bottom right asking the signed-in user to rate the site
 * (1 to 5 stars) with an optional message.
 */
@Component({
  selector: 'app-rating-prompt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIconComponent],
  templateUrl: './rating-prompt.component.html',
  styleUrl: './rating-prompt.component.css',
  viewProviders: [provideIcons({ heroStar, heroStarSolid, heroXMark })],
  host: { '(keydown.escape)': 'dismiss()' },
})
export class RatingPromptComponent {
  readonly #ratingApiService = inject(RatingApiService);
  readonly #errorToastService = inject(ErrorToastService);
  readonly #destroyRef = inject(DestroyRef);

  readonly closed = output<RatingPromptCloseReason>();

  readonly stars: RatingStars[] = [1, 2, 3, 4, 5];
  readonly messageMaxLength = RATING_MESSAGE_MAX_LENGTH;

  readonly rating = signal<RatingStars | null>(null);
  // Star under the mouse: previews the rating
  readonly hoveredStar = signal<RatingStars | null>(null);
  readonly shownRating = computed(() => this.hoveredStar() ?? this.rating());
  readonly message = signal('');
  readonly isSending = signal(false);
  readonly isSent = signal(false);

  #thanksTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.#destroyRef.onDestroy(() => clearTimeout(this.#thanksTimer));
  }

  onMessageInput(event: Event) {
    this.message.set((event.target as HTMLTextAreaElement).value);
  }

  send() {
    const rating = this.rating();
    if (!rating || this.isSending()) return;

    this.isSending.set(true);
    this.#ratingApiService
      .sendRating(rating, this.message())
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => {
          this.isSending.set(false);
          this.isSent.set(true);
          this.#thanksTimer = setTimeout(
            () => this.closed.emit('sent'),
            THANKS_DURATION_MS,
          );
        },
        error: () => {
          this.isSending.set(false);
          this.#errorToastService.showToast('Your rating could not be sent');
        },
      });
  }

  dismiss() {
    // Once sent, closing early still counts as sent
    if (this.isSent()) {
      clearTimeout(this.#thanksTimer);
      this.closed.emit('sent');
      return;
    }
    this.closed.emit('dismissed');
  }
}

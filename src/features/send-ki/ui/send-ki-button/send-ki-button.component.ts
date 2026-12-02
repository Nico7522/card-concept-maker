import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY } from 'rxjs';

import { AuthService, ErrorToastService } from '~/src/shared/api';
import { KiApiService } from '../../api/ki-api.service';

// Length of the burst animation, particles included (see the CSS)
const BURST_DURATION_MS = 1100;

/** Energy particle rising from the ball when the Ki is sent */
interface KiParticle {
  /** Horizontal drift, in px */
  x: number;
  /** Height reached, in px */
  rise: number;
  /** Start after the ball's release, in ms */
  delay: number;
  /** Diameter, in px */
  size: number;
}

const PARTICLES: KiParticle[] = [
  { x: -9, rise: 30, delay: 200, size: 4 },
  { x: -4, rise: 40, delay: 260, size: 3 },
  { x: 0, rise: 46, delay: 220, size: 5 },
  { x: 5, rise: 36, delay: 300, size: 3 },
  { x: 9, rise: 28, delay: 240, size: 4 },
  { x: -6, rise: 22, delay: 380, size: 3 },
  { x: 3, rise: 26, delay: 420, size: 2 },
  { x: 7, rise: 44, delay: 360, size: 2 },
];

/**
 * "Send your Ki" button with the card's Ki count. One Ki per account and card,
 * final, never to one's own card. A visitor is asked to sign in first.
 */
@Component({
  selector: 'app-send-ki-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './send-ki-button.component.html',
  styleUrl: './send-ki-button.component.css',
})
export class SendKiButtonComponent {
  readonly #authService = inject(AuthService);
  readonly #kiApiService = inject(KiApiService);
  readonly #errorToastService = inject(ErrorToastService);
  readonly #destroyRef = inject(DestroyRef);

  readonly cardId = input.required<string>();
  readonly creatorId = input.required<string>();
  /** Saved Ki count of the card */
  readonly kiCount = input(0);
  /** Whether the signed-in user already sent their Ki to the card */
  readonly hasSentKi = input(false);

  /** The Ki was saved: lets the page remember it (e.g. when switching cards) */
  readonly kiSent = output<string>();

  // Shown values: follow the saved ones (and reset when the button shows
  // another card), changed right away on a click
  readonly count = linkedSignal(() => {
    this.cardId();
    return this.kiCount();
  });
  readonly isSent = linkedSignal(() => {
    this.cardId();
    return this.hasSentKi();
  });
  readonly isSending = signal(false);
  readonly isBursting = signal(false);
  readonly particles = PARTICLES;

  readonly isOwnCard = computed(
    () => this.#authService.user()?.uid === this.creatorId(),
  );
  readonly isDisabled = computed(
    () => this.isOwnCard() || this.isSent() || this.isSending(),
  );
  readonly label = computed(() => (this.isSent() ? 'Ki sent' : 'Send your Ki'));
  readonly title = computed(() => {
    if (this.isOwnCard()) return "You can't send Ki to your own card";
    if (this.isSent()) return 'You sent your Ki to this card';
    return this.#authService.user()
      ? 'Send your Ki to this card'
      : 'Log in to send your Ki';
  });

  #burstTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.#destroyRef.onDestroy(() => clearTimeout(this.#burstTimer));
  }

  onClick() {
    if (this.isDisabled()) return;

    // A visitor signs in first, then clicks again (the card may be theirs)
    if (!this.#authService.user()) {
      this.#authService
        .login()
        .pipe(
          // Popup closed or refused: nothing to report
          catchError(() => EMPTY),
          takeUntilDestroyed(this.#destroyRef),
        )
        .subscribe();
      return;
    }

    this.isSent.set(true);
    this.count.update((count) => count + 1);
    this.isSending.set(true);
    this.#startBurst();

    const cardId = this.cardId();
    this.#kiApiService
      .sendKi(cardId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => {
          this.isSending.set(false);
          this.kiSent.emit(cardId);
        },
        error: () => {
          this.isSent.set(false);
          this.count.update((count) => count - 1);
          this.isSending.set(false);
          this.isBursting.set(false);
          this.#errorToastService.showToast('Your Ki could not be sent');
        },
      });
  }

  #startBurst() {
    clearTimeout(this.#burstTimer);
    this.isBursting.set(true);
    this.#burstTimer = setTimeout(
      () => this.isBursting.set(false),
      BURST_DURATION_MS,
    );
  }
}

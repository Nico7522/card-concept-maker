import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import {
  heroArrowLeft,
  heroArrowLongRight,
  heroChevronDoubleRight,
  heroChevronDoubleLeft,
  heroMagnifyingGlassPlus,
  heroPencilSquare,
  heroClipboard,
  heroCheck,
} from '@ng-icons/heroicons/outline';
import { catchError, combineLatest, EMPTY, of, switchMap } from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AuthService } from '~/src/shared/api';
import { DeleteCardButtonComponent } from '~/src/features/delete-card';
import { DownloadCardButtonComponent } from '~/src/features/download-card';
import { ChangeVisibilityComponent } from '~/src/features/card-visibility';
import { KiApiService, SendKiButtonComponent } from '~/src/features/send-ki';
import {
  isRatingAsked,
  isRatingPromptHidden,
  RatingApiService,
  RatingPromptCloseReason,
  RatingPromptComponent,
  rememberRatingSent,
  snoozeRatingPrompt,
} from '~/src/features/rate-app';
import { CardComponent, ResolvedCard } from '~/src/entities/card';
import { formatCardDates } from '../lib/format-card-dates';

const SHARE_BASE_URL = 'https://dokkan-card-maker.com/card/';

@Component({
  selector: 'app-card-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIconComponent,
    RouterModule,
    CardComponent,
    DeleteCardButtonComponent,
    DownloadCardButtonComponent,
    ChangeVisibilityComponent,
    SendKiButtonComponent,
    RatingPromptComponent,
  ],
  templateUrl: './card-details.component.html',
  styleUrl: './card-details.component.css',
  viewProviders: [
    provideIcons({
      heroArrowLeft,
      heroArrowLongRight,
      heroChevronDoubleRight,
      heroChevronDoubleLeft,
      heroMagnifyingGlassPlus,
      heroPencilSquare,
      heroClipboard,
      heroCheck,
    }),
  ],
})
export class CardDetailsComponent {
  readonly #authService = inject(AuthService);
  readonly #router = inject(Router);
  readonly #kiApiService = inject(KiApiService);
  readonly #ratingApiService = inject(RatingApiService);
  readonly #destroyRef = inject(DestroyRef);
  // The displayed card, exported as an image by the download button
  readonly cardComponent = viewChild(CardComponent);
  isCopied = signal(false);

  // Bound from the route resolver (withComponentInputBinding): updated when
  // navigating from one card to another
  readonly card = input.required<ResolvedCard>();

  // Opens on the form of the card from the URL (the transformed form when its
  // id is in the URL), and is reset when another card is displayed
  selectedCard = linkedSignal<'base' | 'transformed'>(() => {
    const { currentCard, transformedCard } = this.card();
    return transformedCard && transformedCard.id === currentCard.id
      ? 'transformed'
      : 'base';
  });

  readonly #currentUserId = computed(() => this.#authService.user()?.uid);
  readonly isOwner = computed(
    () => this.#currentUserId() === this.card().baseCard.creatorId,
  );

  // The card currently displayed (base or transformed form): the title,
  // share link, update and delete actions always target this card
  displayedCard = computed(() => {
    const resolvedCard = this.card();
    return this.selectedCard() === 'transformed' && resolvedCard.transformedCard
      ? resolvedCard.transformedCard
      : resolvedCard.baseCard;
  });
  shareLink = computed(() => SHARE_BASE_URL + (this.displayedCard()?.id ?? ''));
  // Creation / last update dates of the displayed card (base or transformed)
  cardDates = computed(() => {
    const card = this.displayedCard();
    return card ? formatCardDates(card) : null;
  });

  // The base card and its transformed form share the same visibility
  linkedCardIds = computed(() => {
    const resolvedCard = this.card();
    return [resolvedCard.baseCard.id, resolvedCard.transformedCard?.id].filter(
      (id): id is string => !!id,
    );
  });
  // Cards saved before the field existed are made public by a backfill
  isPublic = computed(() => this.card().baseCard.isPublic ?? true);

  // Cards of this page (base and transformed form) the signed-in user already
  // sent Ki to: each form is a separate card with its own Ki
  readonly sentKiCardIds = signal<Set<string>>(new Set());
  // Ki sent on this page: the resolved cards still have the previous count
  readonly #kiSentNow = signal<Set<string>>(new Set());
  readonly displayedKi = computed(() => {
    const card = this.displayedCard();
    if (!card?.id) return null;
    const isSentNow = this.#kiSentNow().has(card.id);
    return {
      cardId: card.id,
      count: (card.kiCount ?? 0) + (isSentNow ? 1 : 0),
      hasSent: isSentNow || this.sentKiCardIds().has(card.id),
    };
  });

  // Rating of the site, asked after creating or updating a card (see
  // #askRatingIfNeeded)
  readonly showRatingPrompt = signal(false);

  onRatingPromptClosed(reason: RatingPromptCloseReason) {
    this.showRatingPrompt.set(false);
    const uid = this.#currentUserId();
    if (!uid) return;
    if (reason === 'sent') {
      rememberRatingSent(uid);
    } else {
      snoozeRatingPrompt(uid);
    }
  }

  // Shown when the page opens right after a card was created or updated, to a
  // signed-in user who didn't rate yet and didn't choose "Not now" recently
  #askRatingIfNeeded() {
    const uid = this.#currentUserId();
    if (!isRatingAsked(this.#router) || !uid || isRatingPromptHidden(uid)) {
      return;
    }

    this.#ratingApiService
      .hasRated(uid)
      .pipe(
        // Check failed: don't ask this time
        catchError(() => EMPTY),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe((hasRated) => {
        if (hasRated) {
          // Rated from another device or browser: remember it here too
          rememberRatingSent(uid);
        } else {
          this.showRatingPrompt.set(true);
        }
      });
  }

  onKiSent(cardId: string) {
    this.#kiSentNow.update((ids) => new Set(ids).add(cardId));
  }

  constructor() {
    combineLatest([this.#authService.user$, toObservable(this.linkedCardIds)])
      .pipe(
        switchMap(([user, cardIds]) =>
          this.#kiApiService
            .getCardIdsWithSentKi(user?.uid ?? null, cardIds)
            // The button stays usable: a second Ki is refused by the rules
            .pipe(catchError(() => of(new Set<string>()))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((cardIds) => this.sentKiCardIds.set(cardIds));

    this.#askRatingIfNeeded();
  }

  onCardDeleted() {
    this.#router.navigate(['user', this.card().currentCard.creatorId, 'cards']);
  }

  copyShareLink() {
    navigator.clipboard.writeText(this.shareLink()).then(() => {
      this.isCopied.set(true);
      setTimeout(() => this.isCopied.set(false), 2000);
    });
  }
}

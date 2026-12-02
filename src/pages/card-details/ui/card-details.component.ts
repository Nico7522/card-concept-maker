import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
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
import {
  catchError,
  combineLatest,
  EMPTY,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { LoaderComponent } from '~/src/shared/ui';
import { AuthService } from '~/src/shared/api';
import { DeleteCardButtonComponent } from '~/src/features/delete-card';
import { DownloadCardButtonComponent } from '~/src/features/download-card';
import { ChangeVisibilityComponent } from '~/src/features/card-visibility';
import { KiApiService, SendKiButtonComponent } from '~/src/features/send-ki';
import { CardComponent, ResolvedCard } from '~/src/entities/card';
import { formatCardDates } from '../lib/format-card-dates';

const SHARE_BASE_URL = 'https://dokkan-card-maker.com/card/';

@Component({
  selector: 'app-card-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIconComponent,
    AsyncPipe,
    LoaderComponent,
    RouterModule,
    CardComponent,
    DeleteCardButtonComponent,
    DownloadCardButtonComponent,
    ChangeVisibilityComponent,
    SendKiButtonComponent,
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
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #authService = inject(AuthService);
  readonly #router = inject(Router);
  readonly #kiApiService = inject(KiApiService);
  // The displayed card, exported as an image by the download button
  readonly cardComponent = viewChild(CardComponent);
  isLoading = signal(true);
  isError = signal(false);
  isCopied = signal(false);
  creatorId = signal<string | null>(null);
  selectedCard = signal<'base' | 'transformed'>('base');
  resolvedCard = signal<ResolvedCard | null>(null);

  // The card currently displayed (base or transformed form): the title,
  // share link, update and delete actions always target this card
  displayedCard = computed(() => {
    const resolvedCard = this.resolvedCard();
    if (!resolvedCard) return null;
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
    const resolvedCard = this.resolvedCard();
    if (!resolvedCard) return [];
    return [resolvedCard.baseCard.id, resolvedCard.transformedCard?.id].filter(
      (id): id is string => !!id,
    );
  });
  // Cards saved before the field existed are made public by a backfill
  isPublic = computed(() => this.resolvedCard()?.baseCard.isPublic ?? true);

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
  }

  card$ = this.#activatedRoute.data.pipe(
    map((data) => data['card'] as ResolvedCard),
    tap((resolvedCard) => {
      const { currentCard, transformedCard } = resolvedCard;
      this.resolvedCard.set(resolvedCard);
      this.creatorId.set(currentCard.creatorId ?? null);
      this.isLoading.set(false);
      const cardToDisplay =
        transformedCard && transformedCard.id === currentCard.id
          ? 'transformed'
          : 'base';
      this.selectedCard.set(cardToDisplay);
    }),
    catchError(() => {
      this.isError.set(true);
      this.isLoading.set(false);
      return EMPTY;
    }),
    shareReplay({ refCount: true, bufferSize: 1 }),
  );
  canUpdate$ = this.card$.pipe(
    switchMap(({ baseCard }) => {
      return this.#authService.user$.pipe(
        map((user) => user?.uid === baseCard.creatorId),
      );
    }),
  );

  onCardDeleted() {
    this.#router.navigate(['user', this.creatorId(), 'cards']);
  }

  copyShareLink() {
    navigator.clipboard.writeText(this.shareLink()).then(() => {
      this.isCopied.set(true);
      setTimeout(() => this.isCopied.set(false), 2000);
    });
  }
}

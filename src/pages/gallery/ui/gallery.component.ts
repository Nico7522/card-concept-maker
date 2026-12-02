import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { RouterModule } from '@angular/router';
import {
  buildCardTiles,
  Card,
  CardRowComponent,
  PublicCardsCursor,
  PublicCardsService,
} from '~/src/entities/card';
import { KiApiService, SendKiButtonComponent } from '~/src/features/send-ki';
import { AuthService } from '~/src/shared/api';
import { environment } from '~/src/environments/environment';

// Cards fetched per "Load more"
const PAGE_SIZE = 24;

/** Public cards of every user, newest first */
@Component({
  selector: 'app-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterModule, CardRowComponent, SendKiButtonComponent],
  templateUrl: './gallery.component.html',
})
export class GalleryComponent {
  readonly #publicCardsService = inject(PublicCardsService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #authService = inject(AuthService);
  readonly #kiApiService = inject(KiApiService);

  readonly #cards = signal<Card[]>([]);
  // Rebuilt from all the loaded cards: the stat bars compare them together
  readonly tiles = computed(() =>
    buildCardTiles(this.#cards(), environment.apiUrl),
  );
  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  /** false until the first page is received */
  readonly isLoaded = signal(false);
  readonly hasMore = signal(false);
  #nextCursor: PublicCardsCursor | null = null;

  /** Loaded cards the signed-in user already sent their Ki to */
  readonly sentKiCardIds = signal<Set<string>>(new Set());

  constructor() {
    this.loadMore();

    // Asked again when cards are loaded or the user signs in / out
    combineLatest([
      this.#authService.user$,
      toObservable(this.#cards).pipe(
        map((cards) => cards.flatMap((card) => (card.id ? [card.id] : []))),
      ),
    ])
      .pipe(
        switchMap(([user, cardIds]) =>
          this.#kiApiService
            .getCardIdsWithSentKi(user?.uid ?? null, cardIds)
            // The buttons stay usable: a second Ki is refused by the rules
            .pipe(catchError(() => of(new Set<string>()))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((cardIds) => this.sentKiCardIds.set(cardIds));
  }

  loadMore() {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.hasError.set(false);

    this.#publicCardsService
      .getPage(PAGE_SIZE, this.#nextCursor)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ({ cards, nextCursor }) => {
          this.#cards.update((loaded) => [...loaded, ...cards]);
          this.#nextCursor = nextCursor;
          this.hasMore.set(nextCursor !== null);
          this.isLoaded.set(true);
          this.isLoading.set(false);
        },
        error: () => {
          // The same page is asked again on retry
          this.hasError.set(true);
          this.isLoading.set(false);
        },
      });
  }
}

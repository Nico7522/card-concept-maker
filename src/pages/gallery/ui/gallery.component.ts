import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  distinctUntilChanged,
  map,
  Observable,
  of,
  Subscription,
  switchMap,
  tap,
} from 'rxjs';
import { RouterModule } from '@angular/router';
import {
  buildCardTiles,
  Card,
  CardRowComponent,
  PublicCardsCursor,
  PublicCardsService,
  PublicCardsSort,
} from '~/src/entities/card';
import { KiApiService, SendKiButtonComponent } from '~/src/features/send-ki';
import { AuthService } from '~/src/shared/api';
import { environment } from '~/src/environments/environment';

// Cards fetched per "Load more"
const PAGE_SIZE = 24;

const SORT_OPTIONS: { value: PublicCardsSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'most-ki', label: 'Most Ki' },
];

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
  #pageRequest: Subscription | null = null;

  readonly sortOptions = SORT_OPTIONS;
  readonly sort = signal<PublicCardsSort>('newest');

  /** Loaded cards the signed-in user already sent their Ki to */
  readonly sentKiCardIds = signal<Set<string>>(new Set());

  constructor() {
    this.loadMore();

    // When the user signs in, out or changes: forget the previous user's Ki and
    // ask for those of all the loaded cards. Each new page then only asks for
    // its own cards (see loadMore).
    this.#authService.user$
      .pipe(
        map((user) => user?.uid ?? null),
        distinctUntilChanged(),
        tap(() => this.sentKiCardIds.set(new Set())),
        switchMap((uid) => this.#fetchSentKi(uid, this.#cards())),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  /** Shows the gallery in another order, from its first page */
  changeSort(sort: PublicCardsSort) {
    if (sort === this.sort()) return;
    // The page of the previous order may still be on its way
    this.#pageRequest?.unsubscribe();
    this.#pageRequest = null;
    this.isLoading.set(false);

    this.sort.set(sort);
    this.#cards.set([]);
    this.#nextCursor = null;
    this.hasMore.set(false);
    this.isLoaded.set(false);
    this.loadMore();
  }

  loadMore() {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.hasError.set(false);

    this.#pageRequest = this.#publicCardsService
      .getPage(PAGE_SIZE, this.sort(), this.#nextCursor)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ({ cards, nextCursor }) => {
          this.#cards.update((loaded) => [...loaded, ...cards]);
          this.#fetchSentKi(this.#authService.user()?.uid ?? null, cards)
            .pipe(takeUntilDestroyed(this.#destroyRef))
            .subscribe();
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

  /**
   * Adds, among the given cards, those the user already sent Ki to.
   * Results are merged (never replaced), so a page received while another
   * request is running is not lost.
   */
  #fetchSentKi(uid: string | null, cards: Card[]): Observable<unknown> {
    const cardIds = cards.flatMap((card) => (card.id ? [card.id] : []));
    if (!uid || cardIds.length === 0) return of(null);

    return this.#kiApiService.getCardIdsWithSentKi(uid, cardIds).pipe(
      tap((found) => {
        // The user changed meanwhile: these Ki are not theirs
        if ((this.#authService.user()?.uid ?? null) !== uid) return;
        this.sentKiCardIds.update((ids) => new Set([...ids, ...found]));
      }),
      // The buttons stay usable: a second Ki is refused by the rules
      catchError(() => of(null)),
    );
  }
}

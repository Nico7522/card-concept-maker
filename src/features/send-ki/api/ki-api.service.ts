import {
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import {
  collectionGroup,
  doc,
  Firestore,
  getDocs,
  increment,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from '@angular/fire/firestore';
import { forkJoin, from, map, Observable, of, throwError } from 'rxjs';
import { AuthService } from '~/src/shared/api';

// Most values a Firestore "in" filter accepts
const IN_FILTER_MAX = 30;

/**
 * Ki given to cards: one per account and card, final, never to one's own card.
 * Each Ki is a document cards/{cardId}/ki/{uid}, written together with +1 on
 * the card's kiCount (the security rules require both).
 */
@Injectable({
  providedIn: 'root',
})
export class KiApiService {
  readonly #injector = inject(Injector);
  readonly #firestore = inject(Firestore);
  readonly #authService = inject(AuthService);

  /** Sends the signed-in user's Ki to the card */
  sendKi(cardId: string): Observable<void> {
    const uid = this.#authService.user()?.uid;
    if (!uid) {
      return throwError(() => new Error('Sign in to send your Ki'));
    }

    return from(
      runInInjectionContext(this.#injector, () => {
        const batch = writeBatch(this.#firestore);
        batch.set(doc(this.#firestore, 'cards', cardId, 'ki', uid), {
          uid,
          cardId,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(this.#firestore, 'cards', cardId), {
          kiCount: increment(1),
        });
        return batch.commit();
      }),
    );
  }

  /**
   * Among the given cards, those the user already sent Ki to.
   * Empty when nobody is signed in (uid null).
   */
  getCardIdsWithSentKi(
    uid: string | null,
    cardIds: string[],
  ): Observable<Set<string>> {
    if (!uid || cardIds.length === 0) return of(new Set<string>());

    const chunks: string[][] = [];
    for (let i = 0; i < cardIds.length; i += IN_FILTER_MAX) {
      chunks.push(cardIds.slice(i, i + IN_FILTER_MAX));
    }

    return forkJoin(
      chunks.map((ids) =>
        from(
          runInInjectionContext(this.#injector, () =>
            getDocs(
              query(
                collectionGroup(this.#firestore, 'ki'),
                where('uid', '==', uid),
                where('cardId', 'in', ids),
              ),
            ),
          ),
        ),
      ),
    ).pipe(
      map(
        (snapshots) =>
          new Set(
            snapshots.flatMap((snapshot) =>
              snapshot.docs.map((kiDoc) => kiDoc.get('cardId') as string),
            ),
          ),
      ),
    );
  }
}

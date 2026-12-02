import {
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import {
  collection,
  Firestore,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  startAfter,
  where,
} from '@angular/fire/firestore';
import { from, map, Observable } from 'rxjs';
import { Card } from '../../model/card-interface';

/** Order of the gallery: newest first, or most Ki first (then newest) */
export type PublicCardsSort = 'newest' | 'most-ki';

/** Position in the gallery, to fetch the page after it */
export type PublicCardsCursor = QueryDocumentSnapshot;

export interface PublicCardsPage {
  cards: Card[];
  /** null when there is no page after this one */
  nextCursor: PublicCardsCursor | null;
}

/**
 * Public cards of every user, for the gallery.
 * Needs composite indexes on cards: isPublic ascending + createdAt descending
 * (newest), and isPublic ascending + kiCount descending + createdAt descending
 * (most Ki). Cards without kiCount are left out of the most Ki order.
 */
@Injectable({
  providedIn: 'root',
})
export class PublicCardsService {
  readonly #injector = inject(Injector);
  readonly #firestore = inject(Firestore);

  getPage(
    pageSize: number,
    sort: PublicCardsSort,
    after: PublicCardsCursor | null = null,
  ): Observable<PublicCardsPage> {
    const cardsCollection = collection(this.#firestore, 'cards');
    // One more card than shown, only to know whether a next page exists
    const q = query(
      cardsCollection,
      where('isPublic', '==', true),
      ...(sort === 'most-ki' ? [orderBy('kiCount', 'desc')] : []),
      orderBy('createdAt', 'desc'),
      ...(after ? [startAfter(after)] : []),
      limit(pageSize + 1),
    );

    return from(runInInjectionContext(this.#injector, () => getDocs(q))).pipe(
      map((snapshot) => {
        const docs = snapshot.docs.slice(0, pageSize);
        const hasNextPage = snapshot.docs.length > pageSize;
        return {
          // Transformed forms are reached from their base card, not listed
          cards: docs
            .map((doc) => ({ id: doc.id, ...doc.data() }) as Card)
            .filter((card) => !card.characterInfo?.activeSkill?.baseCardId),
          nextCursor: hasNextPage ? docs[docs.length - 1] : null,
        };
      }),
    );
  }
}

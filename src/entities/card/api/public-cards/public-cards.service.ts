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

/** Position in the gallery, to fetch the page after it */
export type PublicCardsCursor = QueryDocumentSnapshot;

export interface PublicCardsPage {
  cards: Card[];
  /** null when there is no page after this one */
  nextCursor: PublicCardsCursor | null;
}

/**
 * Public cards of every user, newest first, for the gallery.
 * Needs a composite index on cards: isPublic ascending, createdAt descending.
 */
@Injectable({
  providedIn: 'root',
})
export class PublicCardsService {
  readonly #injector = inject(Injector);
  readonly #firestore = inject(Firestore);

  getPage(
    pageSize: number,
    after: PublicCardsCursor | null = null,
  ): Observable<PublicCardsPage> {
    const cardsCollection = collection(this.#firestore, 'cards');
    // One more card than shown, only to know whether a next page exists
    const q = query(
      cardsCollection,
      where('isPublic', '==', true),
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

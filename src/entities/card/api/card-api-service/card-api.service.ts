import {
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';
import {
  addDoc,
  collection,
  deleteField,
  doc,
  Firestore,
  getDoc,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from '@angular/fire/firestore';
import {
  catchError,
  from,
  Observable,
  of,
  switchMap,
  throwError,
} from 'rxjs';
import { Card } from '../../model/card-interface';

const ACTIVE_SKILL_PATH = 'characterInfo.activeSkill';
const NOT_FOUND_CODE = 'not-found';

@Injectable({
  providedIn: 'root',
})
export class CardApiService {
  readonly #injector = inject(Injector);
  readonly #firestore = inject(Firestore);
  readonly #cardsCollection = collection(this.#firestore, 'cards');

  /**
   * Creates the card, dated with the server time (createdAt and updatedAt),
   * without Ki (kiCount 0, so the gallery can sort it by Ki)
   */
  createCard(card: Card): Observable<{ id: string }> {
    // Dates and Ki are always set here, never taken from the given card
    const { createdAt, updatedAt, kiCount, ...data } = card;
    return from(
      runInInjectionContext(this.#injector, () =>
        addDoc(this.#cardsCollection, {
          ...data,
          kiCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      ),
    );
  }

  /**
   * Updates the card and its updatedAt date. Its createdAt date never changes.
   * The given data is the whole content of the card: without a standby skill or
   * an exchange, the one the card may have had is removed.
   */
  updateCard(id: string, data: Partial<Card>): Observable<void> {
    const { createdAt, updatedAt, standby, exchange, ...changes } = data;
    return from(
      runInInjectionContext(this.#injector, () => {
        const ref = doc(this.#firestore, `cards/${id}`);
        return updateDoc(ref, {
          ...changes,
          standby: standby ?? deleteField(),
          exchange: exchange ?? deleteField(),
          updatedAt: serverTimestamp(),
        });
      }),
    );
  }

  /**
   * Shows or hides cards in the public gallery, all in one write (a card and
   * its transformed form keep the same visibility). The updatedAt date is not
   * changed: the visibility is not part of the card's content.
   */
  setVisibility(cardIds: string[], isPublic: boolean): Observable<void> {
    return from(
      runInInjectionContext(this.#injector, () => {
        const batch = writeBatch(this.#firestore);
        for (const id of cardIds) {
          batch.update(doc(this.#firestore, 'cards', id), { isPublic });
        }
        return batch.commit();
      }),
    );
  }

  /**
   * Marks an existing card as the transformed form of a base card.
   * The rest of its active skill is kept as is.
   * @param transformedCardId - The card that becomes the transformed form.
   * @param baseCardId - The base card it transforms from.
   * @param isPublic - If given, the card gets this visibility too (linked
   * cards share the same one). Otherwise its visibility is kept.
   */
  linkToBaseCard(
    transformedCardId: string,
    baseCardId: string,
    isPublic?: boolean,
  ): Observable<void> {
    const ref = doc(this.#firestore, 'cards', transformedCardId);
    return from(runInInjectionContext(this.#injector, () => getDoc(ref))).pipe(
      switchMap((snapshot) => {
        if (!snapshot.exists()) {
          return throwError(() => new Error('Card not found'));
        }
        const activeSkill = (snapshot.data() as Card).characterInfo
          ?.activeSkill;
        return from(
          runInInjectionContext(this.#injector, () =>
            updateDoc(ref, {
              [ACTIVE_SKILL_PATH]: {
                activeSkillName: '',
                activeSkillCondition: '',
                activeSkillEffect: '',
                ...activeSkill,
                baseCardId,
              },
              ...(isPublic !== undefined && { isPublic }),
              updatedAt: serverTimestamp(),
            }),
          ),
        );
      }),
    );
  }

  /**
   * Removes the link to its base card from a transformed card.
   * Does nothing if the transformed card no longer exists.
   */
  unlinkFromBaseCard(transformedCardId: string): Observable<void> {
    return this.#removeActiveSkillField(transformedCardId, 'baseCardId');
  }

  /**
   * Removes the link to its transformed card from a base card.
   * Does nothing if the base card no longer exists.
   */
  unlinkFromTransformedCard(baseCardId: string): Observable<void> {
    return this.#removeActiveSkillField(baseCardId, 'transformedCardId');
  }

  #removeActiveSkillField(
    cardId: string,
    field: 'baseCardId' | 'transformedCardId',
  ): Observable<void> {
    const ref = doc(this.#firestore, 'cards', cardId);
    // Checked first: with the security rules, updating a missing card is
    // refused (permission-denied) instead of failing with not-found
    return from(runInInjectionContext(this.#injector, () => getDoc(ref))).pipe(
      switchMap((snapshot) =>
        snapshot.exists()
          ? from(
              runInInjectionContext(this.#injector, () =>
                updateDoc(ref, {
                  [`${ACTIVE_SKILL_PATH}.${field}`]: deleteField(),
                  updatedAt: serverTimestamp(),
                }),
              ),
            )
          : of(undefined),
      ),
      // The card may be deleted between the check and the update
      catchError((error: { code?: string }) =>
        error?.code === NOT_FOUND_CODE
          ? of(undefined)
          : throwError(() => error),
      ),
    );
  }
}

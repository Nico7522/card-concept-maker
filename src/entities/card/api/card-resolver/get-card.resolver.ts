import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { Card } from '../../model/card-interface';
import { ResolvedCard } from '../../model/resolved-card';
import { GetTransformedCardService } from '../get-transformed-card/get-transformed-card.service';

/**
 * Two cards are shown together only when the link goes both ways and they
 * have the same creator. A one-way link (the other card was deleted, linked
 * elsewhere since, or belongs to someone else) is ignored: the card is shown
 * alone.
 */
function isLinkedPair(baseCard: Card | null, transformedCard: Card | null) {
  return (
    !!baseCard &&
    !!transformedCard &&
    baseCard.characterInfo?.activeSkill?.transformedCardId ===
      transformedCard.id &&
    transformedCard.characterInfo?.activeSkill?.baseCardId === baseCard.id &&
    baseCard.creatorId === transformedCard.creatorId
  );
}

export const getCardResolver: ResolveFn<ResolvedCard> = (route) => {
  const getTransformedCardService = inject(GetTransformedCardService);
  // One read (getDoc), not a realtime listener: the card is only needed once
  return getTransformedCardService.getCardById(route.params['id']).pipe(
    switchMap((card) => {
      if (!card) {
        throw new Error();
      }
      // Get the transformed card id if it exists
      const transformedCardId =
        card.characterInfo?.activeSkill?.transformedCardId;
      // Get the base card id if it exists
      const baseCardId = card.characterInfo?.activeSkill?.baseCardId;
      // If the base card id exists and the transformed card id is null, get the base card
      if (baseCardId && !transformedCardId) {
        return getTransformedCardService.getCardById(baseCardId).pipe(
          map((baseCard) =>
            baseCard && isLinkedPair(baseCard, card)
              ? { baseCard, transformedCard: card, currentCard: card }
              : { baseCard: card, transformedCard: null, currentCard: card },
          ),
        );
      }
      // If the transformed card id exists and the base card id is null, get the transformed card
      if (transformedCardId && !baseCardId) {
        return getTransformedCardService.getCardById(transformedCardId).pipe(
          map((transformedCard) => ({
            baseCard: card,
            transformedCard: isLinkedPair(card, transformedCard)
              ? transformedCard
              : null,
            currentCard: card,
          })),
        );
      }

      // If the base card id and the transformed card id don't exist, return the card
      return of({
        baseCard: card,
        transformedCard: null,
        currentCard: card,
      });
    }),
    catchError(() => {
      return throwError(() => new Error('Card not found'));
    }),
  );
};

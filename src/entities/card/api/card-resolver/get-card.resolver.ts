import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { ResolvedCard } from '../../model/resolved-card';
import { GetTransformedCardService } from '../get-transformed-card/get-transformed-card.service';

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
          map((baseCard) => {
            // The base card may have been deleted or linked to another card since
            const isStillLinked =
              baseCard?.characterInfo?.activeSkill?.transformedCardId ===
              card.id;
            return baseCard && isStillLinked
              ? { baseCard, transformedCard: card, currentCard: card }
              : { baseCard: card, transformedCard: null, currentCard: card };
          }),
        );
      }
      // If the transformed card id exists and the base card id is null, get the transformed card
      if (transformedCardId && !baseCardId) {
        return getTransformedCardService.getCardById(transformedCardId).pipe(
          map((transformedCard) => ({
            baseCard: card,
            transformedCard,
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

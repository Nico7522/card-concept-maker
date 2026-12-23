import { Card } from '../model/card-interface';
import { Passive } from '../model/passive-type';

/**
 * Passive skill of a card as it is displayed: the condition and the effect of
 * its reversible exchange are added at the end. They are not saved in the
 * passive skill, so the card form does not show them twice.
 */
export function getDisplayedPassive(card: Card): Passive {
  const { exchange, passiveDetails } = card;
  if (!exchange) return passiveDetails;
  return {
    name: passiveDetails?.name ?? '',
    passive: [
      ...(passiveDetails?.passive ?? []),
      {
        passiveConditionActivation: exchange.condition,
        effect: [{ description: exchange.effect, imageSrc: '' }],
      },
    ],
  };
}

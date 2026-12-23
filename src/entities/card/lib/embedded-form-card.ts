import { Card } from '../model/card-interface';
import { StandbyForm } from '../model/standby-type';

/**
 * A standby form as a card, to display it or fill a card form with it.
 * It has no document of its own: no id, and the creator of its base card.
 */
export function standbyFormToCard(
  form: StandbyForm,
  baseCard?: Pick<Card, 'creatorName' | 'creatorId'>,
): Card {
  return {
    ...form,
    creatorName: baseCard?.creatorName ?? '',
    creatorId: baseCard?.creatorId ?? '',
  };
}

import { Card } from '../model/card-interface';
import { EmbeddedForm } from '../model/embedded-form-type';

/**
 * An embedded form (standby, exchange) as a card, to display it or fill a card
 * form with it. It has no document of its own: no id, and the creator of its
 * base card.
 */
export function embeddedFormToCard(
  form: EmbeddedForm,
  baseCard?: Pick<Card, 'creatorName' | 'creatorId'>,
): Card {
  return {
    ...form,
    creatorName: baseCard?.creatorName ?? '',
    creatorId: baseCard?.creatorId ?? '',
  };
}

/**
 * Saved artwork of each form stored inside a card: its standby forms, or the
 * 2nd form of its exchange. In order, null for a form without artwork.
 */
export function getEmbeddedArtworks(
  card: Pick<Card, 'standby' | 'exchange'>,
): (string | null)[] {
  const forms = [
    ...(card.standby?.forms ?? []),
    ...(card.exchange ? [card.exchange.form] : []),
  ];
  return forms.map((form) => form.artwork ?? null);
}

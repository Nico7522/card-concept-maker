import { FormGroup } from '@angular/forms';

import {
  buildExchange,
  buildStandby,
  CardForm,
  generateCard,
} from '~/src/features/card-form';
import { Card } from '~/src/entities/card';
import { Category, Link, PassiveConditionActivation } from '~/src/shared/model';

export function buildGuestPreviewCard(
  form: FormGroup<CardForm>,
  categories: Category[],
  links: Link[],
  passiveConditionActivation: PassiveConditionActivation[],
  // Forms of the standby forms (2nd and 3rd forms), if the card has some
  standbyForms: FormGroup<CardForm>[] = [],
  // Form of the 2nd form of the exchange, if the card has one
  exchangeForm: FormGroup<CardForm> | null = null,
): Card {
  const data = form.getRawValue();
  const { characterInfo, passiveDetails, superAttackInfo } = generateCard(
    form,
    categories,
    links,
    passiveConditionActivation,
  );

  const card: Card = {
    creatorName: '',
    creatorId: '',
    cardName: data.cardName ?? '',
    characterInfo: characterInfo(),
    passiveDetails: passiveDetails(),
    superAttackInfo: superAttackInfo(),
  };
  const gameData = { categories, links, passiveConditionActivation };
  const standby = buildStandby(form, standbyForms, gameData);
  const exchange = buildExchange(form, exchangeForm, gameData);
  // Only set when the card has one: the draft is saved as JSON
  return {
    ...card,
    ...(standby && { standby }),
    ...(exchange && { exchange }),
  };
}

import { FormGroup } from '@angular/forms';
import { EmbeddedForm } from '~/src/entities/card';
import { Category, Link, PassiveConditionActivation } from '~/src/shared/model';
import { CardForm } from '../model/card-form-interface';
import { generateCard } from './generate-card';

export interface EmbeddedFormGameData {
  categories: Category[];
  links: Link[];
  passiveConditionActivation: PassiveConditionActivation[];
}

/**
 * Builds a form stored inside the base card (standby form, 2nd form of an
 * exchange) from its card form.
 * The artwork is only set when given: Firestore rejects undefined values.
 */
export function buildEmbeddedForm(
  form: FormGroup<CardForm>,
  gameData: EmbeddedFormGameData,
  artwork?: string | null,
): EmbeddedForm {
  const { characterInfo, passiveDetails, superAttackInfo } = generateCard(
    form,
    gameData.categories,
    gameData.links,
    gameData.passiveConditionActivation,
  );
  return {
    cardName: form.getRawValue().cardName ?? '',
    characterInfo: characterInfo(),
    passiveDetails: passiveDetails(),
    superAttackInfo: superAttackInfo(),
    ...(artwork && { artwork }),
  };
}

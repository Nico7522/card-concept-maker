import { FormGroup } from '@angular/forms';
import {
  FinishSkill,
  FinishSkillType,
  Standby,
  StandbyForm,
} from '~/src/entities/card';
import { Category, Link, PassiveConditionActivation } from '~/src/shared/model';
import { CardForm } from '../model/card-form-interface';
import { generateCard } from './generate-card';
import { MAX_FINISH_SKILLS } from './create-finish-skill-form-group';

interface StandbyGameData {
  categories: Category[];
  links: Link[];
  passiveConditionActivation: PassiveConditionActivation[];
}

/**
 * Builds the standby skill of a card from its first form and the forms of its
 * standby forms. Undefined when the card has none.
 * Optional values are only set when given: Firestore rejects undefined values.
 * @param artworks - Saved artwork of each standby form (0: 2nd form, 1: 3rd form)
 */
export function buildStandby(
  mainForm: FormGroup<CardForm>,
  standbyForms: FormGroup<CardForm>[],
  gameData: StandbyGameData,
  artworks: (string | null | undefined)[] = [],
): Standby | undefined {
  const standbyGroup = mainForm.controls.standby;
  if (!standbyGroup) return undefined;

  const { formCount, standbyCondition, standbyEffect, finishSkills } =
    standbyGroup.getRawValue();
  if (formCount <= 1) return undefined;

  return {
    condition: standbyCondition,
    effect: standbyEffect,
    finishSkills: finishSkills
      .slice(0, MAX_FINISH_SKILLS)
      .map(({ name, condition, effect, type, icon }): FinishSkill => ({
        ...(name && { name }),
        condition,
        effect,
        // Required by the form validation
        type: type as FinishSkillType,
        ...(icon && { icon }),
      })),
    forms: standbyForms.slice(0, formCount - 1).map((form, index) => {
      const { characterInfo, passiveDetails, superAttackInfo } = generateCard(
        form,
        gameData.categories,
        gameData.links,
        gameData.passiveConditionActivation,
      );
      const artwork = artworks[index];
      const standbyForm: StandbyForm = {
        cardName: form.getRawValue().cardName ?? '',
        characterInfo: characterInfo(),
        passiveDetails: passiveDetails(),
        superAttackInfo: superAttackInfo(),
        ...(artwork && { artwork }),
      };
      return standbyForm;
    }),
  };
}

import { FormControl, FormArray, FormGroup, Validators } from '@angular/forms';
import { Card } from '~/src/entities/card/model/card-interface';
import { Standby } from '~/src/entities/card/model/standby-type';
import { Exchange } from '~/src/entities/card/model/exchange-type';
import { StandbyFormCount } from '~/src/features/card-form/model/standby-form-group-interface';
import { CardForm } from '~/src/features/card-form/model/card-form-interface';
import {
  EffectFormGroup,
  PassivePartFormGroup,
} from '~/src/features/card-form/model/passive-form-group-interface';
import { Category } from '~/src/shared/model';
import { createEffectFormGroup } from './create-effect-form-group';
import {
  createFinishSkillFormGroup,
  MAX_FINISH_SKILLS,
} from './create-finish-skill-form-group';
import {
  Link,
  EffectDuration,
  PassiveConditionActivation,
} from '~/src/shared/model';

export function patchCardForm(
  form: FormGroup<CardForm>,
  card: Card,
  categories: Category[],
  links: Link[],
  passiveConditionActivation: PassiveConditionActivation[],
  effectDuration: EffectDuration[],
) {
  if (card.characterInfo) {
    // The saved standby and exchange differ from their form groups: they are
    // patched on their own
    const { standby: _standby, exchange: _exchange, ...cardFields } = card;
    form.patchValue(cardFields);
    form.get('artwork')?.patchValue(card.artwork ?? null);

    form.get('type')?.patchValue(card.characterInfo.type);
    form.get('class')?.patchValue(card.characterInfo.class);
    form
      .get('isLegendary')
      ?.patchValue(card.characterInfo.isLegendaryCharacter);

    form.get('stats')?.patchValue(card.characterInfo.stats);
    form.get('leaderSkill')?.patchValue(card.characterInfo.leaderSkill);

    form.get('superAttack')?.patchValue({
      superAttackName: card.superAttackInfo?.superAttackName ?? '',
      superAttackEffect: card.superAttackInfo?.superAttackEffect ?? '',
      ultraSuperAttackName: card.superAttackInfo?.ultraSuperAttackName ?? '',
      ultraSuperAttackEffect:
        card.superAttackInfo?.ultraSuperAttackEffect ?? '',
      superAttackIcon: card.superAttackInfo?.superAttackIcon ?? null,
      ultraSuperAttackIcon: card.superAttackInfo?.ultraSuperAttackIcon ?? null,
      hasExSuperAttack: !!card.superAttackInfo?.exSuperAttackEffect,
      exSuperAttackName: card.superAttackInfo?.exSuperAttackName ?? '',
      exSuperAttackCondition:
        card.superAttackInfo?.exSuperAttackCondition ?? '',
      exSuperAttackEffect: card.superAttackInfo?.exSuperAttackEffect ?? '',
      exSuperAttackIcon: card.superAttackInfo?.exSuperAttackIcon ?? null,
    });

    patchStandby(form, card.standby);
    patchExchange(form, card.exchange);

    const selectedCategories = card.characterInfo?.categories
      .map((categoryName) =>
        categories.find((cat) => cat.categoryName === categoryName),
      )
      .filter((cat): cat is Category => cat !== undefined);

    let cateForm = form.get('categories')?.get('categories') as FormArray<
      FormControl<number>
    >;

    cateForm.clear();

    selectedCategories.forEach((category) => {
      return cateForm.push(
        new FormControl(category.value, {
          nonNullable: true,
          validators: [Validators.required],
        }),
      );
    });

    const selectedLinks = card.characterInfo?.links
      .map((linkName) => links.find((link) => link.linkName === linkName))
      .filter((link): link is Link => link !== undefined);

    let linkForm = form.get('links')?.get('links') as FormArray<
      FormControl<number>
    >;

    linkForm.clear();

    selectedLinks.forEach((link) => {
      return linkForm.push(
        new FormControl(link.value, {
          nonNullable: true,
          validators: [Validators.required],
        }),
      );
    });

    form
      .get('passive.passiveName')
      ?.patchValue(card.passiveDetails?.name ?? '');

    const passiveParts = form.get('passive.passivePart') as FormArray<
      FormGroup<PassivePartFormGroup>
    >;
    const passiveData = card.passiveDetails?.passive ?? [];

    if (!passiveData.length) {
      return;
    }

    passiveParts.clear();

    const resolveDuration = (icon?: string | null) => {
      if (!icon) {
        return effectDuration[0].value;
      }

      const match = effectDuration.find(
        (durationOption) => durationOption.icon === icon,
      );

      return match?.value ?? effectDuration[0].value;
    };

    const resolveCondition = (condition: string) => {
      const match = passiveConditionActivation.find(
        (activation) => activation.effect === condition,
      );

      return {
        value: match?.value ?? ('custom' as const),
        customValue: match ? '' : condition,
      };
    };

    passiveData.forEach((passive) => {
      const { value, customValue } = resolveCondition(
        passive.passiveConditionActivation,
      );

      const effects =
        passive.effect?.length && passive.effect.length > 0
          ? passive.effect.map((effect) =>
              createEffectFormGroup(
                effect.description,
                resolveDuration(effect.imageSrc),
                resolveDuration(effect.secondImageSrc),
              ),
            )
          : [createEffectFormGroup()];

      passiveParts.push(
        new FormGroup<PassivePartFormGroup>({
          passiveConditionActivation: new FormControl(value as number, {
            nonNullable: true,
            validators: [Validators.required],
          }),
          customPassiveConditionActivation: new FormControl(customValue, {
            nonNullable: true,
          }),
          effect: new FormArray<FormGroup<EffectFormGroup>>(effects),
        }),
      );
    });
  }

  form.get('activeSkill')?.patchValue({
    hasActiveSkill: Boolean(
      card.characterInfo?.activeSkill?.activeSkillCondition ||
      card.characterInfo?.activeSkill?.activeSkillName ||
      card.characterInfo?.activeSkill?.activeSkillEffect,
    ),
    activeSkillName: card.characterInfo?.activeSkill?.activeSkillName ?? '',
    activeSkillCondition:
      card.characterInfo?.activeSkill?.activeSkillCondition ?? '',
    activeSkillEffect: card.characterInfo?.activeSkill?.activeSkillEffect ?? '',
    hasTransformation: card.characterInfo?.activeSkill?.transformedCardId
      ? true
      : false,
  });

  form.get('domain')?.patchValue({
    hasDomain: card.characterInfo?.domain ? true : false,
    domainName: card.characterInfo?.domain?.domainName ?? '',
    domainEffect: card.characterInfo?.domain?.domainEffect ?? '',
  });
}

/**
 * Fills the standby skill of the first form (only it has one). The finish
 * skills are set before the number of forms: once it is set, the standby forms
 * section appears (see standby-form, which adds a finish skill to an empty list).
 */
function patchStandby(form: FormGroup<CardForm>, standby?: Standby) {
  const standbyGroup = form.controls.standby;
  if (!standbyGroup) return;

  const finishSkills = standbyGroup.controls.finishSkills;
  finishSkills.clear();
  (standby?.finishSkills ?? [])
    .slice(0, MAX_FINISH_SKILLS)
    .forEach((finishSkill) =>
      finishSkills.push(createFinishSkillFormGroup(finishSkill)),
    );

  const formCount = (Math.min(standby?.forms.length ?? 0, 2) +
    1) as StandbyFormCount;
  standbyGroup.patchValue({
    standbyCondition: standby?.condition ?? '',
    standbyEffect: standby?.effect ?? '',
  });
  standbyGroup.controls.formCount.setValue(formCount);
}

/**
 * Fills the exchange of the first form (only it has one). Its 2nd form has its
 * own card form, shown once `hasExchange` is set.
 */
function patchExchange(form: FormGroup<CardForm>, exchange?: Exchange) {
  form.controls.exchange?.patchValue({
    exchangeCondition: exchange?.condition ?? '',
    exchangeEffect: exchange?.effect ?? '',
    hasExchange: !!exchange,
  });
}

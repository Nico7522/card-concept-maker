import {
  AbstractControl,
  FormArray,
  FormControl,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';

export const ultraSuperAttackRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const isLegendary = control.parent?.get('isLegendary');
  const ultraSuperAttackEffect = control.get('ultraSuperAttackEffect');

  if (isLegendary?.value && !ultraSuperAttackEffect?.value) {
    return { ultraSuperAttackRequired: true };
  }
  return null;
};

export const exSuperAttackConditionRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasExSuperAttack = control.get('hasExSuperAttack');
  const exSuperAttackCondition = control.get('exSuperAttackCondition');
  if (hasExSuperAttack?.value && !exSuperAttackCondition?.value) {
    return { exSuperAttackConditionRequired: true };
  }
  return null;
};

export const exSuperAttackEffectRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasExSuperAttack = control.get('hasExSuperAttack');
  const exSuperAttackEffect = control.get('exSuperAttackEffect');
  if (hasExSuperAttack?.value && !exSuperAttackEffect?.value) {
    return { exSuperAttackEffectRequired: true };
  }
  return null;
};

export const activeSkillNameRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasActiveSkill = control.get(
    'hasActiveSkill',
  ) as AbstractControl<boolean>;
  const activeSkillName = control.get('activeSkillName') as FormControl;
  if (hasActiveSkill.value && activeSkillName.value === '') {
    return { activeSkillNameRequired: true };
  }
  return null;
};

export const activeSkillConditionRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasActiveSkill = control.get(
    'hasActiveSkill',
  ) as AbstractControl<boolean>;
  const activeSkillCondition = control.get(
    'activeSkillCondition',
  ) as FormControl;
  if (hasActiveSkill.value && activeSkillCondition.value === '') {
    return { activeSkillConditionRequired: true };
  }
  return null;
};

export const activeSkillEffectRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasActiveSkill = control.get(
    'hasActiveSkill',
  ) as AbstractControl<boolean>;
  const activeSkillEffect = control.get('activeSkillEffect') as FormControl;
  if (hasActiveSkill.value && activeSkillEffect.value === '') {
    return { activeSkillEffectRequired: true };
  }
  return null;
};

export const artworkFormat: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  if (!control.value) {
    return null;
  }
  const validImageRegex = /\.(jpeg|jpg|png|gif|webp)$/i;
  return validImageRegex.test(control.value)
    ? null
    : { invalidArtworkFormat: true };
};

// Same limit as the API (/upload rejects larger files)
export const MAX_ARTWORK_SIZE_MB = 10;
export const MAX_ARTWORK_SIZE_BYTES = MAX_ARTWORK_SIZE_MB * 1024 * 1024;

/**
 * The control only holds the file name, so the size is checked when the file
 * is picked and read here through `isTooLarge`.
 */
export const artworkMaxSize =
  (isTooLarge: () => boolean): ValidatorFn =>
  (): ValidationErrors | null =>
    isTooLarge() ? { artworkTooLarge: true } : null;

export const domainNameRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasDomain = control.get('hasDomain') as AbstractControl<boolean>;
  const domainName = control.get('domainName') as FormControl;
  if (hasDomain.value && domainName.value === '') {
    return { domainNameRequired: true };
  }
  return null;
};

export const domainEffectRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasDomain = control.get('hasDomain') as AbstractControl<boolean>;
  const domainEffect = control.get('domainEffect') as FormControl;
  if (hasDomain.value && domainEffect.value === '') {
    return { domainEffectRequired: true };
  }
  return null;
};

// The standby condition and effect are required once the card has 2 or 3 forms
export const standbyConditionRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const formCount = control.get('formCount') as AbstractControl<number>;
  const standbyCondition = control.get('standbyCondition') as FormControl;
  if (formCount.value > 1 && standbyCondition.value === '') {
    return { standbyConditionRequired: true };
  }
  return null;
};

export const standbyEffectRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const formCount = control.get('formCount') as AbstractControl<number>;
  const standbyEffect = control.get('standbyEffect') as FormControl;
  if (formCount.value > 1 && standbyEffect.value === '') {
    return { standbyEffectRequired: true };
  }
  return null;
};

// A standby skill needs 1 finish skill, 2 with 3 forms (the 2nd one leads to the 3rd form)
export const finishSkillsMissing: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const formCount = control.get('formCount') as AbstractControl<number>;
  const finishSkills = control.get('finishSkills') as FormArray;
  if (formCount.value <= 1) {
    return null;
  }
  const requiredCount = formCount.value === 3 ? 2 : 1;
  return finishSkills.length < requiredCount
    ? { finishSkillsMissing: { requiredCount } }
    : null;
};

// The exchange condition and effect are required once the card has an exchange
export const exchangeConditionRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasExchange = control.get('hasExchange') as AbstractControl<boolean>;
  const exchangeCondition = control.get('exchangeCondition') as FormControl;
  if (hasExchange.value && exchangeCondition.value === '') {
    return { exchangeConditionRequired: true };
  }
  return null;
};

export const exchangeEffectRequired: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const hasExchange = control.get('hasExchange') as AbstractControl<boolean>;
  const exchangeEffect = control.get('exchangeEffect') as FormControl;
  if (hasExchange.value && exchangeEffect.value === '') {
    return { exchangeEffectRequired: true };
  }
  return null;
};

export const categoryAlreadySelected: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const categoriesFormArray = control.get('categories') as FormArray<
    FormControl<number>
  >;
  const categories = categoriesFormArray.value;

  const seen = new Set<number>();
  for (const category of categories) {
    if (category !== null && category !== undefined) {
      if (seen.has(category)) {
        return { categoryAlreadySelected: true };
      }
      seen.add(category);
    }
  }

  return null;
};

export const linkAlreadySelected: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const linksFormArray = control.get('links') as FormArray<FormControl<number>>;
  const links = linksFormArray.value;

  const seen = new Set<number>();
  for (const link of links) {
    if (link !== null && link !== undefined) {
      if (seen.has(link)) {
        return { linkAlreadySelected: true };
      }
      seen.add(link);
    }
  }

  return null;
};

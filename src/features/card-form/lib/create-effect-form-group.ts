import { FormControl, FormGroup, Validators } from '@angular/forms';
import { EffectFormGroup } from '../model/passive-form-group-interface';

// Value of the "None" option in effect-duration.json: no logo
export const NO_EFFECT_LOGO = 1;

/**
 * Creates the form group of a passive effect: its description and up to two
 * logos (a card effect can show two, e.g. a duration and an arrow).
 */
export function createEffectFormGroup(
  description = '',
  firstLogo = NO_EFFECT_LOGO,
  secondLogo = NO_EFFECT_LOGO,
): FormGroup<EffectFormGroup> {
  return new FormGroup<EffectFormGroup>({
    effectDescription: new FormControl(description, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    effectDuration: new FormControl(firstLogo, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    secondEffectDuration: new FormControl(secondLogo, {
      nonNullable: true,
    }),
  });
}

import { FormControl, FormGroup, Validators } from '@angular/forms';
import { FinishSkill } from '~/src/entities/card';
import { FinishSkillFormGroup } from '../model/finish-skill-form-group-interface';

// Most finish skills a card can have
export const MAX_FINISH_SKILLS = 2;

// Longest text of a standby skill or a finish skill (same limit as the
// Firestore security rules)
export const STANDBY_TEXT_MAX_LENGTH = 1000;

/**
 * Creates the form group of a finish skill of the standby skill, empty or
 * filled with a saved one.
 */
export function createFinishSkillFormGroup(
  finishSkill?: FinishSkill,
): FormGroup<FinishSkillFormGroup> {
  return new FormGroup<FinishSkillFormGroup>({
    // Optional, like the EX super attack name
    name: new FormControl(finishSkill?.name ?? '', {
      nonNullable: true,
    }),
    condition: new FormControl(finishSkill?.condition ?? '', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    effect: new FormControl(finishSkill?.effect ?? '', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    type: new FormControl(finishSkill?.type ?? null, {
      validators: [Validators.required],
    }),
    icon: new FormControl(finishSkill?.icon ?? null),
  });
}

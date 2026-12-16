import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FinishSkillFormGroup } from './finish-skill-form-group-interface';

// Number of forms of the card: 1 without standby skill, 2 or 3 with one
export type StandbyFormCount = 1 | 2 | 3;

export interface StandbyFormGroup {
  formCount: FormControl<StandbyFormCount>;
  standbyCondition: FormControl<string>;
  standbyEffect: FormControl<string>;
  // Disabled while the card has no standby skill (keeps what was typed)
  finishSkills: FormArray<FormGroup<FinishSkillFormGroup>>;
}

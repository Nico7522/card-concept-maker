import { FormControl } from '@angular/forms';
import { FinishSkillType, SuperAttackIcon } from '~/src/entities/card';

export interface FinishSkillFormGroup {
  name: FormControl<string>;
  condition: FormControl<string>;
  effect: FormControl<string>;
  // null until chosen: the type is required
  type: FormControl<FinishSkillType | null>;
  icon: FormControl<SuperAttackIcon | null>;
}

import { FormControl } from '@angular/forms';
import { SuperAttackIcon } from '~/src/entities/card';

export interface SuperAttackFormGroup {
  superAttackName: FormControl<string>;
  superAttackEffect: FormControl<string>;
  superAttackIcon: FormControl<SuperAttackIcon | null>;
  ultraSuperAttackName: FormControl<string>;
  ultraSuperAttackEffect: FormControl<string>;
  ultraSuperAttackIcon: FormControl<SuperAttackIcon | null>;
}

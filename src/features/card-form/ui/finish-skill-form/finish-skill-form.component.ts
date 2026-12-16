import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgSelectComponent } from '@ng-select/ng-select';

import { FINISH_SKILL_TYPES } from '~/src/entities/card';
import { ErrorComponent } from '~/src/shared/ui';
import { FinishSkillFormGroup } from '../../model/finish-skill-form-group-interface';
import { SuperAttackIconPickerComponent } from '../super-attack-icon-picker/super-attack-icon-picker.component';
import { STANDBY_TEXT_MAX_LENGTH } from '../../lib/create-finish-skill-form-group';

// Unique per instance: a card can have two finish skills
let nextId = 0;

/**
 * One finish skill of the standby skill: name, logo, type (counterattack or
 * charge), condition and effect. Its form group comes from the parent list.
 */
@Component({
  selector: 'app-finish-skill-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    ErrorComponent,
    SuperAttackIconPickerComponent,
  ],
  templateUrl: './finish-skill-form.component.html',
  styleUrl: './finish-skill-form.component.css',
})
export class FinishSkillFormComponent {
  form = input.required<FormGroup<FinishSkillFormGroup>>();
  title = input.required<string>();
  // Shows the button removing this finish skill
  removable = input(false);
  remove = output<void>();

  readonly types = FINISH_SKILL_TYPES;
  readonly textMaxLength = STANDBY_TEXT_MAX_LENGTH;
  readonly idPrefix = `finish-skill-${nextId++}`;
}

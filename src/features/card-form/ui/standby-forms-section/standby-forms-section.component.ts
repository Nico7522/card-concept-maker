import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { CardFormComponent } from '../card-form.component';
import { StandbyFormCount } from '../../model/standby-form-group-interface';
import { getStandbyFormKey } from '../../lib/standby-form-keys';

// Artwork picked in the form of a standby form (0: 2nd form, 1: 3rd form)
export interface StandbyArtworkEvent {
  index: number;
  formData: FormData;
}

/**
 * Forms of the standby forms of a card, shown below its first form: the 2nd
 * form, and the 3rd one for a card with 3 forms. They cannot have a standby
 * skill or a transformation themselves.
 */
@Component({
  selector: 'app-standby-forms-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CardFormComponent],
  templateUrl: './standby-forms-section.component.html',
})
export class StandbyFormsSectionComponent {
  // Parent of the standby card forms (see createCardFormPageState)
  standbyCardForm = input.required<FormGroup>();
  formCount = input.required<StandbyFormCount>();
  standbyArtwork = output<StandbyArtworkEvent>();

  // One entry per standby form: 1 for 2 forms, 2 for 3 forms
  readonly forms = computed(() =>
    Array.from({ length: this.formCount() - 1 }, (_, index) => ({
      index,
      controlKey: getStandbyFormKey(index),
      // The 2nd form (standby) may have no super attack
      areSuperAttacksRequired: index !== 0,
      title:
        index === 0
          ? '2nd Form (Standby)'
          : '3rd Form (After the Finish Skill)',
    })),
  );

  onArtwork(index: number, formData: FormData) {
    this.standbyArtwork.emit({ index, formData });
  }
}

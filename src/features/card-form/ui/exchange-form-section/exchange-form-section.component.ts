import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

import { CardFormComponent } from '../card-form.component';
import { EXCHANGE_FORM_KEY } from '../../lib/exchange-form-key';

/**
 * Form of the 2nd form of a card with a reversible exchange, shown below its
 * first form. It cannot have a transformation, a standby skill, an exchange or
 * a domain itself.
 */
@Component({
  selector: 'app-exchange-form-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CardFormComponent],
  templateUrl: './exchange-form-section.component.html',
})
export class ExchangeFormSectionComponent {
  // Parent of the form of the 2nd form (see createCardFormPageState)
  exchangeCardForm = input.required<FormGroup>();
  exchangeArtwork = output<FormData>();

  readonly controlKey = EXCHANGE_FORM_KEY;
}

import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { Card } from '../../model/card-interface';
import { environment } from '~/src/environments/environment';

// Frame drawn around a form: none (base card), "Apt. Passive" (transformed
// card, 2nd form of an exchange) or "Standby Skill" (forms of a standby skill)
export type CardFormFrame = 'none' | 'apt-passive' | 'standby';

// One form of the card listed in the modal
export interface CardFormEntry {
  card: Card;
  // Condition to switch to this form, "-" when there is none
  condition: string | null;
  frame: CardFormFrame;
}

/**
 * Forms of a card (base card and transformed card, or the forms of a standby
 * skill or an exchange): clicking one shows it on the card.
 */
@Component({
  selector: 'app-card-transformation-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './card-transformation-modal.component.html',
  styleUrl: './card-transformation-modal.component.css',
})
export class CardTransformationModalComponent {
  forms = input.required<CardFormEntry[]>();
  // Index of the form displayed on the card
  selectedIndex = input(0);

  selectForm = output<number>();
  close = output();

  getArtwork(card: Card): string | null {
    return card.artwork ? `${environment.apiUrl}/${card.artwork}` : null;
  }

  onClose() {
    this.close.emit();
  }

  onSelectForm(index: number) {
    this.selectForm.emit(index);
  }
}

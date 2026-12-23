import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Card } from '../../model/card-interface';

@Component({
  selector: 'app-card-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './card-header.component.html',
  styleUrl: './card-header.component.css',
})
export class CardHeaderComponent {
  card = input.required<Card>();
  showEchangeButton = input.required<boolean>();
  // The button opens the forms of a standby skill instead of a transformation
  isStandby = input(false);
  // Shows the reversible exchange button below the type icon
  hasExchange = input(false);
  isAmodalOpen = input.required<boolean>();
  openDomainDetailsModal = output<void>();
  openTransformationModal = output<void>();
  // Same button, with "standby" written on it for a standby skill
  echangeButton = computed(() =>
    this.isStandby()
      ? { src: 'standby_btn.png', alt: 'Standby forms button' }
      : { src: 'echange_btn.png', alt: 'Transformed card button' },
  );
  cardRarityIcon = computed(() =>
    this.card().characterInfo?.isLegendaryCharacter
      ? 'cha_rare_sm_lr.png'
      : 'cha_rare_sm_ur.png',
  );
  cardTypeIcon = computed(() =>
    this.card().characterInfo?.type && this.card().characterInfo?.class
      ? '/' +
        this.card().characterInfo?.class +
        this.card().characterInfo?.type +
        '.png'
      : '',
  );
  /**
   * Splits "[Title] Name" into its title and name, shown in two vertical
   * columns. A name without a title in brackets stays on a single column.
   */
  readonly cardTitle = computed(() => this.#splitCardName().title);
  readonly characterName = computed(() => this.#splitCardName().name);

  #splitCardName(): { title: string; name: string } {
    const cardName = this.card().cardName?.trim() ?? '';
    const match = /^(\[[^\]]*\])\s*(.*)$/.exec(cardName);
    return match && match[2]
      ? { title: match[1], name: match[2] }
      : { title: '', name: cardName };
  }

  showDomainDetailsModal() {
    this.openDomainDetailsModal.emit();
  }

  showTransformationModal() {
    this.openTransformationModal.emit();
  }
}

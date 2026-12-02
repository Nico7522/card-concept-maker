import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CardTile } from '../../lib/build-card-tiles';
import { LrLightningComponent } from '../lr-lightning/lr-lightning.component';

/**
 * One card of a list (My Cards, gallery): thumbnail | name + stat bars |
 * leader skill + categories. Links to the card's page.
 */
@Component({
  selector: 'app-card-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe, RouterLink, LrLightningComponent],
  templateUrl: './card-row.component.html',
  styleUrl: './card-row.component.css',
})
export class CardRowComponent {
  readonly tile = input.required<CardTile>();
  /** "by <creator>" under the name, for lists of several users' cards */
  readonly showCreator = input(false);
}

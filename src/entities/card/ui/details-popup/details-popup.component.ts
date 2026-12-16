import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// One part of the popup: an orange title and its full text in white
export interface DetailsPopupSection {
  title: string;
  text: string | null | undefined;
}

/**
 * Green box showing the full text of a card row (active skill, standby
 * skill...), opened with appDetailsToggle. Drawn above the row it is in.
 */
@Component({
  selector: 'app-details-popup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './details-popup.component.html',
})
export class DetailsPopupComponent {
  sections = input.required<DetailsPopupSection[]>();
}

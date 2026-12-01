import { ChangeDetectionStrategy, Component, computed, model } from '@angular/core';
import { ActiveIndexDirective } from '../active-index.directive';
import { DisplayedPart } from '../../model/displayed-part-type';

@Component({
  selector: 'app-card-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ActiveIndexDirective],
  templateUrl: './card-footer.component.html',
  styleUrl: './card-footer.component.css',
})
export class CardFooterComponent {
  showedParts = model.required<DisplayedPart[]>();
  displayedPartsIndex = model.required<number>();

  // e.g. "Passive, 2 of 4"
  readonly currentPartLabel = computed(() => {
    const parts = this.showedParts();
    const index = this.displayedPartsIndex();
    const part = parts[index] ?? '';
    const name = part.charAt(0).toUpperCase() + part.slice(1);
    return `${name}, ${index + 1} of ${parts.length}`;
  });

  switchDisplayedParts(direction: 'left' | 'right') {
    this.displayedPartsIndex.update((val) =>
      direction === 'left'
        ? val === 0
          ? this.showedParts().length - 1
          : val - 1
        : val === this.showedParts().length - 1
          ? 0
          : val + 1,
    );
  }
}

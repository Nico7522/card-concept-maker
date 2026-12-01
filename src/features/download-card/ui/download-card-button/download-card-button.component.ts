import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import { heroArrowDownTray } from '@ng-icons/heroicons/outline';
import { ErrorToastService } from '~/src/shared/api';
import { CardComponent } from '~/src/entities/card';
import { downloadCardAsPng } from '../../lib/download-card-as-png';

/**
 * Downloads the displayed card as a single PNG image: every part (stats,
 * passive, links, categories) and the details shown in modals (super attack,
 * passive details, domain).
 */
@Component({
  selector: 'app-download-card-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIconComponent],
  template: `
    <button
      type="button"
      class="dokkan-btn dokkan-btn--icon"
      [attr.aria-label]="isExporting() ? 'Preparing the image' : 'Download card as PNG'"
      [attr.aria-busy]="isExporting()"
      [disabled]="isExporting() || !card()"
      (click)="download()"
    >
      <ng-icon name="heroArrowDownTray" class="h-5 w-5" />
    </button>
  `,
  viewProviders: [provideIcons({ heroArrowDownTray })],
})
export class DownloadCardButtonComponent {
  readonly #errorToastService = inject(ErrorToastService);
  readonly #appRef = inject(ApplicationRef);

  /** The displayed card to capture */
  readonly card = input<CardComponent>();
  readonly cardName = input.required<string>();

  readonly isExporting = signal(false);

  async download(): Promise<void> {
    const card = this.card();
    if (!card || this.isExporting()) return;

    this.isExporting.set(true);
    // The part the user was looking at, shown again after the capture
    const initialPart = card.displayedPartsIndex();
    // Each view is rendered right away (tick), before it is captured
    const render = () => this.#appRef.tick();

    // Each view first closes the modal of the previous view (or one the user
    // left open), which would otherwise cover the capture
    const showPart = (index: number) => () => {
      card.closeModal();
      card.displayedPartsIndex.set(index);
      render();
    };
    const showModal = (open: () => void) => () => {
      card.closeModal();
      open();
      render();
    };

    // Details only shown in a modal are captured right after their part
    const { characterInfo, passiveDetails, superAttackInfo } = card.card();
    const views = card.showedParts().flatMap((part, index) => {
      const partViews = [showPart(index)];
      if (part === 'stats' && superAttackInfo) {
        partViews.push(showModal(() => card.onSuperAttackDetailsModalOpen()));
      }
      if (part === 'passive' && passiveDetails) {
        partViews.push(showModal(() => card.onPassiveDetailsModalOpen()));
      }
      return partViews;
    });
    if (characterInfo?.domain) {
      views.push(showModal(() => card.onDomainDetailsModalOpen()));
    }

    // Same image on every screen: the card is captured at its real size,
    // not zoomed out to fit a small screen
    card.isFullSize.set(true);
    try {
      await downloadCardAsPng(
        card.cardRoot().nativeElement,
        this.cardName(),
        views,
      );
    } catch {
      this.#errorToastService.showToast('The card image could not be created');
    } finally {
      card.closeModal();
      card.displayedPartsIndex.set(initialPart);
      card.isFullSize.set(false);
      this.isExporting.set(false);
    }
  }
}

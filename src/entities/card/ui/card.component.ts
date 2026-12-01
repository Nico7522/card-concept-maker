import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  inputBinding,
  linkedSignal,
  model,
  OnDestroy,
  outputBinding,
  signal,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import {
  heroArrowLeft,
  heroArrowLongRight,
  heroChevronDoubleLeft,
  heroChevronDoubleRight,
  heroMagnifyingGlassPlus,
} from '@ng-icons/heroicons/outline';

import { NgOptimizedImage } from '@angular/common';
import { environment } from '~/src/environments/environment';
import { SuperAttackDetailsModalComponent } from './super-attack-details-modal/super-attack-details-modal.component';
import { Card } from '..';
import { DomainModalComponent } from './domain-modal/domain-modal.component';
import { CardHeaderComponent } from './card-header/card-header.component';
import { CardFooterComponent } from './card-footer/card-footer.component';
import { CardPassivePartComponent } from './card-passive-part/card-passive-part.component';
import { CardStatsPartComponent } from './card-stats-part/card-stats-part.component';
import { DisplayedPart } from '../model/displayed-part-type';
import { CardLinksPartComponent } from './card-links-part/card-links-part.component';
import { CardCategoriesPartComponent } from './card-categories-part/card-categories-part.component';
import { PassiveDetailsModalComponent } from './card-passive-part/passive-details-modal/passive-details-modal.component';
import { CardTransformationModalComponent } from './card-transformation-modal/card-transformation-modal.component';

type GlobalModal =
  | PassiveDetailsModalComponent
  | SuperAttackDetailsModalComponent
  | DomainModalComponent
  | CardTransformationModalComponent;

// Size the card is drawn at: it is then zoomed as a whole to fit its container
const CARD_WIDTH = 450;

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgOptimizedImage,
    CardHeaderComponent,
    CardFooterComponent,
    CardPassivePartComponent,
    CardStatsPartComponent,
    CardLinksPartComponent,
    CardCategoriesPartComponent,
  ],
  templateUrl: './card.component.html',
  styleUrl: './card.component.css',
  viewProviders: [
    provideIcons({
      heroArrowLeft,
      heroArrowLongRight,
      heroChevronDoubleRight,
      heroChevronDoubleLeft,
      heroMagnifyingGlassPlus,
    }),
  ],
  host: {
    // Block: its width is the space available to the card
    class: 'block w-full',
  },
})
export class CardComponent implements OnDestroy {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  // Available width / card width, never above 1
  readonly #fitScale = signal(1);
  /** True while the card must be rendered at its real size (e.g. image export) */
  readonly isFullSize = signal(false);
  /** Zoom applied to the card, the same rendering on every screen */
  readonly scale = computed(() => (this.isFullSize() ? 1 : this.#fitScale()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) =>
        this.#fitScale.set(
          Math.min(1, entry.contentRect.width / CARD_WIDTH) || 1,
        ),
      );
      observer.observe(this.#host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  showedParts = signal<DisplayedPart[]>([
    'stats',
    'passive',
    'links',
    'categories',
  ]);
  displayedPartsIndex = signal<number>(0);
  isAmodalOpen = signal(false);
  imageSize = signal<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  displayedParts = computed(
    () => this.showedParts()[this.displayedPartsIndex()],
  );
  displayArtworkFullScreen = computed(
    () => this.imageSize().width >= 1200 && this.imageSize().height >= 1600,
  );
  baseCard = input.required<Card>();
  transformedCard = input.required<Card | null>();
  // cardToDisplay = input.required<'base' | 'transformed'>();
  selectedCard = model<'base' | 'transformed'>('base');

  card = linkedSignal(() => {
    if (this.selectedCard() === 'base') {
      return this.baseCard();
    } else {
      return this.transformedCard() as Card;
    }
  });
  showEchangeButton = computed(() => this.transformedCard() !== null);
  readonly imgUrl = computed(
    () => environment.apiUrl + '/' + this.card().artwork,
  );

  /** Root element of the card, e.g. to export it as an image */
  readonly cardRoot = viewChild.required<ElementRef<HTMLElement>>('cardRoot');

  globalModal = viewChild.required('globalModal', {
    read: ViewContainerRef,
  });
  globalModalRef: ComponentRef<GlobalModal> | null = null;

  onSuperAttackDetailsModalOpen() {
    this.isAmodalOpen.set(true);
    const componentRef = this.globalModal().createComponent(
      SuperAttackDetailsModalComponent,
      {
        bindings: [
          inputBinding('characterInfo', () => this.card().characterInfo),
          inputBinding('superAttackInfo', () => this.card().superAttackInfo),
          outputBinding('close', () => {
            this.isAmodalOpen.set(false);

            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
        ],
      },
    );
    this.globalModalRef = componentRef;
  }

  onDomainDetailsModalOpen() {
    this.isAmodalOpen.set(true);
    const componentRef = this.globalModal().createComponent(
      DomainModalComponent,
      {
        bindings: [
          inputBinding('domain', () => this.card().characterInfo?.domain),
          outputBinding('close', () => {
            this.isAmodalOpen.set(false);
            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
        ],
      },
    );
    this.globalModalRef = componentRef;
  }
  onPassiveDetailsModalOpen() {
    this.isAmodalOpen.set(true);
    const componentRef = this.globalModal().createComponent(
      PassiveDetailsModalComponent,
      {
        bindings: [
          inputBinding('passiveDetails', () => this.card().passiveDetails),
          inputBinding(
            'attack',
            () => this.card().characterInfo?.stats?.attack,
          ),
          inputBinding(
            'defense',
            () => this.card().characterInfo?.stats?.defense,
          ),
          outputBinding('close', () => {
            this.isAmodalOpen.set(false);
            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
        ],
      },
    );
    this.globalModalRef = componentRef;
  }
  onTransformationModalOpen() {
    this.isAmodalOpen.set(true);
    const componentRef = this.globalModal().createComponent(
      CardTransformationModalComponent,
      {
        bindings: [
          inputBinding('baseCard', () => this.baseCard()),
          inputBinding('transformedCard', () => this.transformedCard()),
          inputBinding('selectedCard', () => this.selectedCard()),
          outputBinding('close', () => {
            this.isAmodalOpen.set(false);
            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
          outputBinding('switchToTransformedCard', () => {
            this.selectedCard.set('transformed');
            this.isAmodalOpen.set(false);
            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
          outputBinding('switchToBaseCard', () => {
            this.selectedCard.set('base');
            this.isAmodalOpen.set(false);
            if (this.globalModalRef) {
              this.globalModalRef.destroy();
            }
          }),
        ],
      },
    );
    this.globalModalRef = componentRef;
  }
  /** Closes the details modal currently open over the card, if any */
  closeModal() {
    this.globalModalRef?.destroy();
    this.globalModalRef = null;
    this.isAmodalOpen.set(false);
  }

  ngOnDestroy() {
    if (this.globalModalRef) {
      this.globalModalRef.destroy();
    }
  }

  onImageLoad(img: Event) {
    const image = img.target as HTMLImageElement;
    this.imageSize.set({
      width: image.naturalWidth,
      height: image.naturalHeight,
    });
  }
}

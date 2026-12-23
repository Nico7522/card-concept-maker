import {
  afterNextRender,
  Binding,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  inputBinding,
  linkedSignal,
  model,
  OnDestroy,
  outputBinding,
  signal,
  Type,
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
import { Card } from '../model/card-interface';
import { DomainModalComponent } from './domain-modal/domain-modal.component';
import { CardHeaderComponent } from './card-header/card-header.component';
import { CardFooterComponent } from './card-footer/card-footer.component';
import { CardPassivePartComponent } from './card-passive-part/card-passive-part.component';
import { CardStatsPartComponent } from './card-stats-part/card-stats-part.component';
import { DisplayedPart } from '../model/displayed-part-type';
import { CardLinksPartComponent } from './card-links-part/card-links-part.component';
import { CardCategoriesPartComponent } from './card-categories-part/card-categories-part.component';
import { PassiveDetailsModalComponent } from './card-passive-part/passive-details-modal/passive-details-modal.component';
import { FinishSkillsModalComponent } from './card-passive-part/finish-skills-modal/finish-skills-modal.component';
import {
  CardFormEntry,
  CardTransformationModalComponent,
} from './card-transformation-modal/card-transformation-modal.component';
import { embeddedFormToCard } from '../lib/embedded-form-card';
import { getDisplayedPassive } from '../lib/displayed-passive';

type GlobalModal =
  | PassiveDetailsModalComponent
  | FinishSkillsModalComponent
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
    '(document:keydown.escape)': 'closeModal()',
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
  displayedParts = computed(
    () => this.showedParts()[this.displayedPartsIndex()],
  );
  baseCard = input.required<Card>();
  transformedCard = input.required<Card | null>();
  selectedCard = model<'base' | 'transformed'>('base');

  // Forms stored inside the base card, shown as cards: its standby forms (2nd
  // and 3rd forms), or the 2nd form of its exchange. A card has at most one of:
  // a transformation, a standby skill, an exchange.
  readonly embeddedForms = computed(() => {
    const baseCard = this.baseCard();
    const forms =
      baseCard.standby?.forms ??
      (baseCard.exchange ? [baseCard.exchange.form] : []);
    return forms.map((form) => embeddedFormToCard(form, baseCard));
  });
  readonly hasStandby = computed(
    () => this.transformedCard() === null && !!this.baseCard().standby,
  );
  readonly hasExchange = computed(
    () =>
      this.transformedCard() === null &&
      !this.hasStandby() &&
      !!this.baseCard().exchange,
  );
  // Displayed form: 0 for the base card, 1 for the 2nd form, 2 for the 3rd
  // form. Back to the base card when another card is shown.
  readonly selectedEmbeddedForm = linkedSignal<Card[], number>({
    source: this.embeddedForms,
    computation: () => 0,
  });

  card = linkedSignal(() => {
    if (this.selectedCard() === 'transformed' && this.transformedCard()) {
      return this.transformedCard() as Card;
    }
    const embeddedForm =
      this.transformedCard() === null
        ? this.embeddedForms()[this.selectedEmbeddedForm() - 1]
        : undefined;
    return embeddedForm ?? this.baseCard();
  });
  showEchangeButton = computed(
    () => this.transformedCard() !== null || this.hasStandby(),
  );
  readonly imgUrl = computed(
    () => environment.apiUrl + '/' + this.card().artwork,
  );

  /** Root element of the card, e.g. to export it as an image */
  readonly cardRoot = viewChild.required<ElementRef<HTMLElement>>('cardRoot');

  globalModal = viewChild.required('globalModal', {
    read: ViewContainerRef,
  });
  globalModalRef: ComponentRef<GlobalModal> | null = null;
  // Element focused before the modal opened (its button), focused again on close
  #focusBeforeModal: HTMLElement | null = null;
  readonly #injector = inject(Injector);

  onSuperAttackDetailsModalOpen() {
    this.#openModal(SuperAttackDetailsModalComponent, [
      inputBinding('characterInfo', () => this.card().characterInfo),
      inputBinding('superAttackInfo', () => this.card().superAttackInfo),
    ]);
  }

  onDomainDetailsModalOpen() {
    this.#openModal(DomainModalComponent, [
      inputBinding('domain', () => this.card().characterInfo?.domain),
    ]);
  }

  // With the condition and effect of the exchange (base card only: its 2nd form
  // has none)
  readonly #displayedPassive = computed(() => getDisplayedPassive(this.card()));

  onPassiveDetailsModalOpen() {
    this.#openModal(PassiveDetailsModalComponent, [
      inputBinding('passiveDetails', () => this.#displayedPassive()),
      inputBinding('attack', () => this.card().characterInfo?.stats?.attack),
      inputBinding('defense', () => this.card().characterInfo?.stats?.defense),
    ]);
  }

  onFinishSkillsModalOpen() {
    this.#openModal(FinishSkillsModalComponent, [
      inputBinding(
        'finishSkills',
        () => this.card().standby?.finishSkills ?? [],
      ),
    ]);
  }

  // Forms listed in the transformation modal, with the condition to reach each
  readonly #modalForms = computed((): CardFormEntry[] => {
    const baseCard = this.baseCard();
    const baseEntry: CardFormEntry = {
      card: baseCard,
      condition: null,
      frame: 'none',
    };
    const transformedCard = this.transformedCard();
    if (transformedCard) {
      return [
        baseEntry,
        {
          card: transformedCard,
          condition:
            baseCard.characterInfo?.activeSkill?.activeSkillCondition ?? null,
          frame: 'apt-passive',
        },
      ];
    }
    // 2nd form of an exchange: its effect, then its condition, like in the game
    const exchange = baseCard.exchange;
    if (exchange && this.hasExchange()) {
      return [
        baseEntry,
        ...this.embeddedForms().map(
          (card): CardFormEntry => ({
            card,
            condition: `${exchange.effect} ${exchange.condition}`,
            frame: 'apt-passive',
          }),
        ),
      ];
    }
    // 2nd form: condition of the standby skill. 3rd form: condition of the
    // 2nd finish skill, the one leading to it.
    const standby = baseCard.standby;
    const standbyConditions = [
      standby?.condition,
      standby?.finishSkills[1]?.condition,
    ];
    return [
      baseEntry,
      ...this.embeddedForms().map(
        (card, index): CardFormEntry => ({
          card,
          condition: standbyConditions[index] ?? null,
          frame: 'standby',
        }),
      ),
    ];
  });

  // Index of the displayed form in the modal list
  readonly #selectedModalIndex = computed(() => {
    if (this.transformedCard()) {
      return this.selectedCard() === 'transformed' ? 1 : 0;
    }
    return this.selectedEmbeddedForm();
  });

  onTransformationModalOpen() {
    this.#openModal(CardTransformationModalComponent, [
      inputBinding('forms', () => this.#modalForms()),
      inputBinding('selectedIndex', () => this.#selectedModalIndex()),
      outputBinding<number>('selectForm', (index) => {
        if (this.transformedCard()) {
          this.selectedCard.set(index === 1 ? 'transformed' : 'base');
        } else {
          this.selectedEmbeddedForm.set(index);
        }
        this.closeModal();
      }),
    ]);
  }

  /** Closes the details modal currently open over the card, if any */
  closeModal() {
    if (!this.globalModalRef) return;
    this.globalModalRef.destroy();
    this.globalModalRef = null;
    this.isAmodalOpen.set(false);
    // Back to the button that opened it, without scrolling the page. After the
    // render: that button is disabled while a modal is open.
    const previousFocus = this.#focusBeforeModal;
    this.#focusBeforeModal = null;
    afterNextRender(() => previousFocus?.focus({ preventScroll: true }), {
      injector: this.#injector,
    });
  }

  /**
   * Opens a details modal over the card: it closes with its OK button or
   * Escape, and gets the focus so the keyboard navigation starts inside it.
   */
  #openModal<T extends GlobalModal>(component: Type<T>, bindings: Binding[]) {
    this.closeModal();
    this.#focusBeforeModal = document.activeElement as HTMLElement | null;
    this.isAmodalOpen.set(true);

    const componentRef = this.globalModal().createComponent(component, {
      bindings: [...bindings, outputBinding('close', () => this.closeModal())],
    });
    this.globalModalRef = componentRef;

    afterNextRender(
      () =>
        componentRef.location.nativeElement
          .querySelector('[role="dialog"]')
          ?.focus({ preventScroll: true }),
      { injector: this.#injector },
    );
  }

  ngOnDestroy() {
    this.globalModalRef?.destroy();
  }
}

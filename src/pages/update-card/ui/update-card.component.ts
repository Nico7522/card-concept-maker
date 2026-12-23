import {
  AfterViewInit,
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  viewChild,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import {
  heroArchiveBoxXMark,
  heroArrowLeft,
  heroArrowLongRight,
  heroPlus,
} from '@ng-icons/heroicons/outline';
import { catchError, combineLatest, EMPTY, filter, take } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';

import { Router } from '@angular/router';
import {
  AuthService,
  ErrorToastService,
  GameDataService,
  LoadingService,
} from '~/src/shared/api';
import {
  CardFormComponent,
  CardForm,
  CardPersistenceService,
  patchCardForm,
  TransformationSelectorComponent,
  StandbyFormsSectionComponent,
  ExchangeFormSectionComponent,
  createCardFormPageState,
  scrollToFirstInvalidField,
  StandbyFormCount,
} from '~/src/features/card-form';
import {
  ResolvedCard,
  embeddedFormToCard,
  UserCardsService,
} from '~/src/entities/card';
import {
  HasUnsavedChanges,
  warnBeforeUnload,
} from '~/src/features/unsaved-changes';
import { ASK_RATING_STATE } from '~/src/features/rate-app';

@Component({
  selector: 'app-update-card-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CardFormComponent,
    TransformationSelectorComponent,
    StandbyFormsSectionComponent,
    ExchangeFormSectionComponent,
  ],
  templateUrl: './update-card.component.html',
  styleUrl: './update-card.component.css',
  viewProviders: [
    provideIcons({
      heroArchiveBoxXMark,
      heroArrowLeft,
      heroArrowLongRight,
      heroPlus,
    }),
  ],
})
export class UpdateCardComponent
  implements HasUnsavedChanges, OnInit, AfterViewInit
{
  readonly #cardPersistenceService = inject(CardPersistenceService);
  readonly #router = inject(Router);
  readonly #authService = inject(AuthService);
  readonly #errorToastService = inject(ErrorToastService);
  readonly #gameDataService = inject(GameDataService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #loadingService = inject(LoadingService);
  readonly #injector = inject(Injector);
  readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly transformationSection = viewChild('transformationSection', {
    read: ElementRef<HTMLElement>,
  });
  #hasScrolledToTransformation = false;

  readonly formState = createCardFormPageState(inject(UserCardsService));

  constructor() {
    // Closing the tab or reloading with unsaved changes asks for confirmation
    warnBeforeUnload(this);
  }

  cardForm = this.formState.cardForm;
  transformedCardForm = this.formState.transformedCardForm;
  standbyCardForm = this.formState.standbyCardForm;
  exchangeCardForm = this.formState.exchangeCardForm;
  artwork = this.formState.artwork;
  transformedArtwork = this.formState.transformedArtwork;
  isFormSubmitted = this.formState.isFormSubmitted;
  hasSubmitAttempt = this.formState.hasSubmitAttempt;
  isTransformationSelectionMissing =
    this.formState.isTransformationSelectionMissing;
  hasTransformation = this.formState.hasTransformation;
  transformationMode = this.formState.transformationMode;
  selectedExistingCardId = this.formState.selectedExistingCardId;
  showTransformationSection = this.formState.showTransformationSection;
  isExistingCardMode = this.formState.isExistingCardMode;
  handleArtwork = this.formState.handleArtwork;
  handleTransformedArtwork = this.formState.handleTransformedArtwork;
  handleTransformationChanged = this.formState.handleTransformationChanged;
  hasStandby = this.formState.hasStandby;
  standbyFormCount = this.formState.standbyFormCount;
  handleStandbyArtwork = this.formState.handleStandbyArtwork;
  handleStandbyChanged = this.formState.handleStandbyChanged;
  hasExchange = this.formState.hasExchange;
  handleExchangeArtwork = this.formState.handleExchangeArtwork;
  handleExchangeChanged = this.formState.handleExchangeChanged;


  // Bound from the route resolver (withComponentInputBinding). Its currentCard
  // is the card of the URL (the base card or its transformed form).
  readonly card = input.required<ResolvedCard>();
  readonly baseCard = computed(() => this.card().baseCard);
  readonly transformedCard = computed(() => this.card().transformedCard);

  // Cards selectable as the transformed form of the card being edited:
  // - the card being edited is excluded (a card can't transform into itself)
  // - the currently linked card is kept, even though it is filtered out of the
  //   user's cards for already having a link, so it stays displayed as selected
  readonly #userCards = toSignal(this.formState.userCards$, {
    initialValue: [],
  });
  readonly userCards = computed(() => {
    const baseCard = this.baseCard();
    const transformedCard = this.transformedCard();
    const selectableCards = this.#userCards().filter(
      (userCard) => userCard.id !== baseCard.id,
    );
    const isLinkedCardMissing =
      transformedCard &&
      !selectableCards.some((userCard) => userCard.id === transformedCard.id);
    return isLinkedCardMissing
      ? [transformedCard, ...selectableCards]
      : selectableCards;
  });

  // Before the first render: the transformation section must already be shown
  // when the forms are filled in ngAfterViewInit
  ngOnInit(): void {
    // Same for the standby forms: their section is shown before they are filled
    const standbyFormCount = this.baseCard().standby?.forms.length ?? 0;
    if (standbyFormCount > 0) {
      this.standbyFormCount.set(
        Math.min(standbyFormCount + 1, 3) as StandbyFormCount,
      );
    }

    // Same for the 2nd form of the exchange
    if (this.baseCard().exchange) {
      this.hasExchange.set(true);
    }

    const transformedCardId =
      this.baseCard().characterInfo?.activeSkill?.transformedCardId;
    if (transformedCardId) {
      this.hasTransformation.set(true);
      this.transformationMode.set('existing');
      this.selectedExistingCardId.set(transformedCardId);
    }
  }

  onSubmit() {
    const validated = this.formState.validateForms();
    if (!validated) {
      this.#scrollToFirstInvalidField();
      return;
    }

    const user = this.#authService.user();
    if (!user) return;

    const baseCard = this.baseCard();
    const transformedCard = this.transformedCard();
    const transformedForm = this.formState.getTransformedForm();

    // Always use baseCard.id for updates (URL might be transformed card's ID).
    // Both are always set by the resolver (Firestore document ids).
    const baseCardId = baseCard.id ?? this.card().currentCard.id;
    if (!baseCardId) return;

    this.#loadingService.start();
    this.isFormSubmitted.set(true);

    // transformedCardId: either selected from dropdown (mode 'select') or existing linked card (mode 'existing')
    const transformedCardId =
      this.transformationMode() === 'select'
        ? this.selectedExistingCardId()
        : transformedCard?.id ?? null;

    const previousTransformedCardId = transformedCard?.id ?? null;

    const embeddedFormsParams = {
      currentStandby: baseCard.standby ?? null,
      standbyForms: validated.standbyForms,
      standbyArtworks: this.formState.standbyArtworks(),
      currentExchange: baseCard.exchange ?? null,
      exchangeForm: validated.exchangeForm,
      exchangeArtwork: this.formState.exchangeArtwork(),
    };

    const request$ = this.hasTransformation()
      ? this.#cardPersistenceService.updateCardWithTransformation({
          baseCardId,
          mainForm: validated.mainForm,
          mainArtwork: this.artwork(),
          currentArtwork: baseCard.artwork ?? null,
          ...embeddedFormsParams,
          mode: this.transformationMode(),
          transformedCardId,
          transformedForm,
          transformedArtwork: this.transformedArtwork(),
          currentTransformedArtwork: transformedCard?.artwork ?? null,
          previousTransformedCardId,
        })
      : this.#cardPersistenceService.updateCard({
          baseCardId,
          mainForm: validated.mainForm,
          mainArtwork: this.artwork(),
          currentArtwork: baseCard.artwork ?? null,
          previousTransformedCardId,
          ...embeddedFormsParams,
        });

    request$
      .pipe(
        take(1),
        catchError(() => {
          // Not saved: leaving the page must warn about the changes again
          this.isFormSubmitted.set(false);
          this.#errorToastService.showToast(
            'An error occurred while updating the card',
            { persistent: true },
          );
          this.#loadingService.stop();
          return EMPTY;
        }),
      )
      .subscribe(() => {
        this.#router.navigate(['/card', baseCardId], {
          state: ASK_RATING_STATE,
        });
        this.#loadingService.stop();
      });
  }

  ngAfterViewInit(): void {
    this.#loadingService.start();
    const nestedCardForm = this.formState.getNestedForm();
    const transformedCardForm = this.formState.getTransformedForm();
    const standbyForms = this.formState.getStandbyForms();
    const exchangeForm = this.formState.getExchangeForm();
    combineLatest([
      this.#gameDataService.categories$,
      this.#gameDataService.links$,
      this.#gameDataService.passiveConditionActivation$,
      this.#gameDataService.effectDuration$,
      this.#authService.user$.pipe(filter((user) => !!user)),
    ])
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe(
        ([
          categories,
          links,
          passiveConditionActivation,
          effectDuration,
        ]) => {
          if (nestedCardForm) {
            patchCardForm(
              nestedCardForm,
              this.baseCard(),
              categories,
              links,
              passiveConditionActivation,
              effectDuration,
            );
          }
          const transformedCard = this.transformedCard();
          if (transformedCardForm && transformedCard) {
            patchCardForm(
              transformedCardForm,
              transformedCard,
              categories,
              links,
              passiveConditionActivation,
              effectDuration,
            );
          }
          const standbyCards = this.baseCard().standby?.forms ?? [];
          standbyForms.forEach((form, index) => {
            const standbyCard = standbyCards[index];
            if (!standbyCard) return;
            patchCardForm(
              form,
              embeddedFormToCard(standbyCard),
              categories,
              links,
              passiveConditionActivation,
              effectDuration,
            );
          });
          const exchange = this.baseCard().exchange;
          if (exchangeForm && exchange) {
            patchCardForm(
              exchangeForm,
              embeddedFormToCard(exchange.form),
              categories,
              links,
              passiveConditionActivation,
              effectDuration,
            );
          }
          this.#loadingService.stop();
          this.#scrollToTransformationIfOpenedFromIt();
        },
      );
  }

  // After the error messages are rendered, bring the first invalid field into view
  #scrollToFirstInvalidField() {
    afterNextRender(
      () => scrollToFirstInvalidField(this.#elementRef.nativeElement),
      { injector: this.#injector },
    );
  }

  // When the update page is opened from the transformed card, scroll to its form
  #scrollToTransformationIfOpenedFromIt() {
    const urlCardId = this.card().currentCard.id;
    const isOpenedFromTransformedCard =
      !!this.transformedCard() && this.transformedCard()?.id === urlCardId;
    if (!isOpenedFromTransformedCard || this.#hasScrolledToTransformation) {
      return;
    }
    this.#hasScrolledToTransformation = true;
    afterNextRender(
      () =>
        this.transformationSection()?.nativeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        }),
      { injector: this.#injector },
    );
  }

  hasUnsavedChanges(): boolean {
    return this.formState.hasUnsavedChanges();
  }
}

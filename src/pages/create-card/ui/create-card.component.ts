import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  ElementRef,
  inject,
  Injector,
  inputBinding,
  OnDestroy,
  signal,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideIcons } from '@ng-icons/core';
import {
  heroArchiveBoxXMark,
  heroArrowLeft,
  heroArrowLongRight,
  heroPlus,
} from '@ng-icons/heroicons/outline';
import { AsyncPipe } from '@angular/common';
import {
  catchError,
  combineLatest,
  debounceTime,
  EMPTY,
  map,
  merge,
  Observable,
  take,
} from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import {
  AuthService,
  ErrorToastService,
  GameDataService,
  LoadingService,
} from '~/src/shared/api';
import {
  HasUnsavedChanges,
  warnBeforeUnload,
} from '~/src/features/unsaved-changes';
import {
  CardForm,
  CardFormComponent,
  CardPersistenceService,
  TransformationSelectorComponent,
  StandbyFormsSectionComponent,
  ExchangeFormSectionComponent,
  createCardFormPageState,
  scrollToFirstInvalidField,
} from '~/src/features/card-form';
import {
  clearDraft,
  DraftBannerComponent,
  loadDraft,
  saveDraft,
  StoredDraft,
} from '~/src/features/card-draft';
import { VisibilityToggleComponent } from '~/src/features/card-visibility';
import { ASK_RATING_STATE } from '~/src/features/rate-app';
import { buildGuestPreviewCard } from '../lib/build-guest-preview-card';
import {
  buildCreateCardDraft,
  CardGameData,
  CREATE_CARD_DRAFT_MAX_AGE_MS,
  CreateCardDraft,
  getCreateCardDraftKey,
  restoreExchangeForm,
  restoreMainCard,
  restoreStandbyForms,
  restoreTransformedCard,
} from '../lib/create-card-draft';
import { Card, CardComponent, UserCardsService } from '~/src/entities/card';

@Component({
  selector: 'app-create-card-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CardFormComponent,
    TransformationSelectorComponent,
    StandbyFormsSectionComponent,
    ExchangeFormSectionComponent,
    AsyncPipe,
    DraftBannerComponent,
    VisibilityToggleComponent,
  ],
  templateUrl: './create-card.component.html',
  styleUrl: './create-card.component.css',
  viewProviders: [
    provideIcons({
      heroArchiveBoxXMark,
      heroArrowLeft,
      heroArrowLongRight,
      heroPlus,
    }),
  ],
})
export class CreateCardComponent implements OnDestroy, HasUnsavedChanges {
  readonly #authService = inject(AuthService);
  readonly #cardPersistenceService = inject(CardPersistenceService);
  readonly #errorToastService = inject(ErrorToastService);
  readonly #router = inject(Router);
  readonly #gameDataService = inject(GameDataService);
  readonly #loadingService = inject(LoadingService);
  readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);

  readonly formState = createCardFormPageState(inject(UserCardsService));

  /** Only signed-in users save cards, so only they choose the visibility */
  readonly isSignedIn = computed(() => this.#authService.user() !== null);
  /** Visibility of the new card(s): listed in the gallery by default */
  readonly isPublic = signal(true);

  // Draft of this page, kept in the browser (see features/card-draft)
  #draftKey: string | null = null;
  /** Draft found when the page opened, waiting for Restore or Discard */
  readonly pendingDraft = signal<StoredDraft<CreateCardDraft> | null>(null);

  constructor() {
    // Closing the tab or reloading with unsaved changes asks for confirmation
    warnBeforeUnload(this);
    this.#initDraft();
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
  userCards$ = this.formState.userCards$;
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

  card = viewChild.required('card', { read: ViewContainerRef });
  componentRefs: ComponentRef<CardComponent> | null = null;

  onSubmit() {
    const validated = this.formState.validateForms();
    if (!validated) {
      this.#scrollToFirstInvalidField();
      return;
    }

    if (this.#authService.user() !== null) {
      this.#createCardForAuthenticatedUser(
        validated.mainForm,
        validated.standbyForms,
        validated.exchangeForm,
      );
    } else {
      this.#ShowPreviewCardForGuest(
        validated.mainForm,
        validated.transformedForm ?? undefined,
        validated.standbyForms,
        validated.exchangeForm,
      );
    }
  }

  // After the error messages are rendered, bring the first invalid field into view
  #scrollToFirstInvalidField() {
    afterNextRender(
      () => scrollToFirstInvalidField(this.#elementRef.nativeElement),
      { injector: this.#injector },
    );
  }

  #createCardForAuthenticatedUser(
    mainForm: FormGroup<CardForm>,
    standbyForms: FormGroup<CardForm>[],
    exchangeForm: FormGroup<CardForm> | null,
  ) {
    this.#loadingService.start();
    this.isFormSubmitted.set(true);

    const transformedForm = this.formState.getTransformedForm();

    // A card has at most one of: a standby skill, an exchange, a transformation
    const request$ = this.hasStandby()
      ? this.#cardPersistenceService.createCardWithStandby({
          mainForm,
          mainArtwork: this.artwork(),
          isPublic: this.isPublic(),
          standbyForms,
          standbyArtworks: this.formState.standbyArtworks(),
        })
      : exchangeForm
      ? this.#cardPersistenceService.createCardWithExchange({
          mainForm,
          mainArtwork: this.artwork(),
          isPublic: this.isPublic(),
          exchangeForm,
          exchangeArtwork: this.formState.exchangeArtwork(),
        })
      : this.hasTransformation()
      ? this.#cardPersistenceService.createCardWithTransformation({
          mainForm,
          mainArtwork: this.artwork(),
          mode: this.transformationMode(),
          existingCardId: this.selectedExistingCardId(),
          transformedForm,
          transformedArtwork: this.transformedArtwork(),
          isPublic: this.isPublic(),
        })
      : this.#cardPersistenceService.createCard({
          mainForm,
          mainArtwork: this.artwork(),
          isPublic: this.isPublic(),
        });

    request$
      .pipe(
        take(1),
        catchError(() => {
          this.#loadingService.stop();
          // Not saved: the changes are kept in the draft again
          this.isFormSubmitted.set(false);
          this.#saveDraft();
          this.#errorToastService.showToast(
            'An error occurred while creating the card',
            { persistent: true },
          );
          return EMPTY;
        }),
      )
      .subscribe((result) => {
        // The card is saved: its draft is not needed anymore
        if (this.#draftKey) clearDraft(this.#draftKey);
        this.#router.navigate(['/card', result.id], {
          state: ASK_RATING_STATE,
        });
        this.#loadingService.stop();
      });
  }

  #ShowPreviewCardForGuest(
    form: FormGroup<CardForm>,
    transformedForm?: FormGroup<CardForm>,
    standbyForms: FormGroup<CardForm>[] = [],
    exchangeForm: FormGroup<CardForm> | null = null,
  ) {
    const categories = this.#gameDataService.categories();
    const links = this.#gameDataService.links();
    const passiveConditionActivation =
      this.#gameDataService.passiveConditionActivation();

    const baseCard = buildGuestPreviewCard(
      form,
      categories,
      links,
      passiveConditionActivation,
      standbyForms,
      exchangeForm,
    );
    const transformedCard: Card | null = transformedForm
      ? buildGuestPreviewCard(
          transformedForm,
          categories,
          links,
          passiveConditionActivation,
        )
      : null;

    if (this.componentRefs) {
      this.componentRefs.destroy();
    }

    const componentRef = this.card().createComponent(CardComponent, {
      bindings: [
        inputBinding('baseCard', () => baseCard),
        inputBinding('transformedCard', () => transformedCard),
      ],
    });

    this.componentRefs = componentRef;
  }

  ngOnDestroy() {
    this.componentRefs?.destroy();
  }

  hasUnsavedChanges() {
    return this.formState.hasUnsavedChanges();
  }

  restoreDraft() {
    const draft = this.pendingDraft()?.data;
    this.pendingDraft.set(null);
    if (!draft) return;

    this.#gameData$.pipe(take(1)).subscribe((gameData) => {
      restoreMainCard(this.formState, draft, gameData);
      // The transformed card form, the standby forms and the 2nd form of the
      // exchange appear with their section
      afterNextRender(
        () => {
          restoreTransformedCard(this.formState, draft, gameData);
          restoreStandbyForms(this.formState, draft, gameData);
          restoreExchangeForm(this.formState, draft, gameData);
        },
        { injector: this.#injector },
      );
    });
  }

  discardDraft() {
    if (this.#draftKey) clearDraft(this.#draftKey);
    this.pendingDraft.set(null);
  }

  readonly #gameData$: Observable<CardGameData> = combineLatest([
    this.#gameDataService.categories$,
    this.#gameDataService.links$,
    this.#gameDataService.passiveConditionActivation$,
    this.#gameDataService.effectDuration$,
  ]).pipe(
    map(([categories, links, passiveConditionActivation, effectDuration]) => ({
      categories,
      links,
      passiveConditionActivation,
      effectDuration,
    })),
  );

  #initDraft() {
    // One draft per account: the key is known once the auth state is
    this.#authService.user$
      .pipe(take(1), takeUntilDestroyed())
      .subscribe((user) => {
        this.#draftKey = getCreateCardDraftKey(user?.uid ?? null);
        this.pendingDraft.set(
          loadDraft<CreateCardDraft>(
            this.#draftKey,
            CREATE_CARD_DRAFT_MAX_AGE_MS,
          ),
        );
      });

    // Saved a second after the last change of the forms, of the transformation,
    // of the standby skill or of the exchange
    merge(
      this.cardForm.valueChanges,
      this.transformedCardForm.valueChanges,
      this.standbyCardForm.valueChanges,
      this.exchangeCardForm.valueChanges,
      toObservable(this.hasTransformation),
      toObservable(this.standbyFormCount),
      toObservable(this.hasExchange),
      toObservable(this.transformationMode),
      toObservable(this.selectedExistingCardId),
    )
      .pipe(debounceTime(1000), takeUntilDestroyed())
      .subscribe(() => this.#saveDraft());
  }

  #saveDraft() {
    // While the banner is shown, the previous draft must not be overwritten
    if (!this.#draftKey || this.pendingDraft()) return;
    // Nothing typed yet, or the card is being created
    if (!this.formState.hasUnsavedChanges()) return;

    try {
      const draft = buildCreateCardDraft(this.formState, {
        categories: this.#gameDataService.categories(),
        links: this.#gameDataService.links(),
        passiveConditionActivation:
          this.#gameDataService.passiveConditionActivation(),
        effectDuration: this.#gameDataService.effectDuration(),
      });
      if (draft) saveDraft(this.#draftKey, draft);
    } catch {
      // A form in an unexpected state can't be turned into a card: the
      // previous draft is kept and the next change will try again
    }
  }
}

import { computed, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { UserCardsService } from '~/src/entities/card';
import { CardForm } from '../model/card-form-interface';
import { TransformationMode } from '../model/transformation-mode.type';
import { StandbyFormCount } from '../model/standby-form-group-interface';
import {
  StandbyChangedEvent,
  TransformationChangedEvent,
} from '../ui/card-form.component';
import { StandbyArtworkEvent } from '../ui/standby-forms-section/standby-forms-section.component';
import { getStandbyFormKey } from './standby-form-keys';

export function createCardFormPageState(userCardsService: UserCardsService) {
  const cardForm = new FormGroup({});
  const transformedCardForm = new FormGroup({});
  // Parent of the forms of the standby forms (2nd and 3rd forms)
  const standbyCardForm = new FormGroup({});
  const artwork = signal<FormData | null>(null);
  const transformedArtwork = signal<FormData | null>(null);
  // Artwork picked for each standby form (0: 2nd form, 1: 3rd form)
  const standbyArtworks = signal<(FormData | null)[]>([null, null]);
  const isFormSubmitted = signal(false);
  // Set on every submit click, valid or not: shows errors that don't rely on `dirty`
  const hasSubmitAttempt = signal(false);
  const hasTransformation = signal(false);
  const transformationMode = signal<TransformationMode>('existing');
  const selectedExistingCardId = signal<string | null>(null);
  // Number of forms of the card: 1 without standby skill
  const standbyFormCount = signal<StandbyFormCount>(1);

  const showTransformationSection = computed(() => hasTransformation());
  const hasStandby = computed(() => standbyFormCount() > 1);
  const isExistingCardMode = computed(
    () => transformationMode() === 'existing',
  );
  const userCards$ = userCardsService.userCards$;
  // "Select an existing card" mode without a selected card
  const isTransformationSelectionMissing = computed(
    () =>
      hasTransformation() && !isExistingCardMode() && !selectedExistingCardId(),
  );

  function getNestedForm(): FormGroup<CardForm> | null {
    return cardForm.get('cardForm') as FormGroup<CardForm> | null;
  }

  function getTransformedForm(): FormGroup<CardForm> | null {
    if (!hasTransformation() || !isExistingCardMode()) return null;
    return transformedCardForm.get(
      'transformedCardForm',
    ) as FormGroup<CardForm> | null;
  }

  // Forms of the standby forms, in order (empty without standby skill)
  function getStandbyForms(): FormGroup<CardForm>[] {
    return Array.from(
      { length: standbyFormCount() - 1 },
      (_, index) =>
        standbyCardForm.get(getStandbyFormKey(index)) as FormGroup<CardForm> | null,
    ).filter((form): form is FormGroup<CardForm> => form !== null);
  }

  function validateForms(): {
    mainForm: FormGroup<CardForm>;
    transformedForm: FormGroup<CardForm> | null;
    standbyForms: FormGroup<CardForm>[];
  } | null {
    hasSubmitAttempt.set(true);

    const mainForm = getNestedForm();
    const hasTransformedForm = hasTransformation() && isExistingCardMode();
    const standbyForms = getStandbyForms();
    const isValid =
      !!mainForm?.valid &&
      (!hasTransformedForm || !!getTransformedForm()?.valid) &&
      !isTransformationSelectionMissing() &&
      standbyForms.every((form) => form.valid);

    if (!mainForm || !isValid) {
      // Every error message is shown on `dirty`: reveal them all at once
      cardForm.markAllAsDirty();
      if (hasTransformedForm) transformedCardForm.markAllAsDirty();
      if (hasStandby()) standbyCardForm.markAllAsDirty();
      return null;
    }

    // Only once valid: an invalid attempt must keep the unsaved changes warning
    isFormSubmitted.set(true);

    return {
      mainForm,
      transformedForm: getTransformedForm(),
      standbyForms,
    };
  }

  function hasUnsavedChanges(): boolean {
    const mainDirty = cardForm.dirty;
    const transDirty =
      hasTransformation() && isExistingCardMode() && transformedCardForm.dirty;
    const standbyDirty = hasStandby() && standbyCardForm.dirty;
    return (mainDirty || transDirty || standbyDirty) && !isFormSubmitted();
  }

  return {
    cardForm,
    transformedCardForm,
    standbyCardForm,
    artwork,
    transformedArtwork,
    standbyArtworks,
    isFormSubmitted,
    hasSubmitAttempt,
    hasTransformation,
    transformationMode,
    selectedExistingCardId,
    standbyFormCount,

    showTransformationSection,
    hasStandby,
    isExistingCardMode,
    isTransformationSelectionMissing,
    userCards$,

    handleArtwork: (fd: FormData) => artwork.set(fd),
    handleTransformedArtwork: (fd: FormData) => transformedArtwork.set(fd),
    handleStandbyArtwork: ({ index, formData }: StandbyArtworkEvent) =>
      standbyArtworks.update((artworks) =>
        artworks.map((current, i) => (i === index ? formData : current)),
      ),
    handleTransformationChanged: (e: TransformationChangedEvent) =>
      hasTransformation.set(e.hasTransformation),
    handleStandbyChanged: (e: StandbyChangedEvent) => {
      standbyFormCount.set(e.formCount);
      // A removed form loses its picked artwork: added again, it starts empty
      standbyArtworks.update((artworks) =>
        artworks.map((artwork, index) =>
          index < e.formCount - 1 ? artwork : null,
        ),
      );
    },

    getNestedForm,
    getTransformedForm,
    getStandbyForms,
    validateForms,
    hasUnsavedChanges,
  };
}

export type CardFormPageState = ReturnType<typeof createCardFormPageState>;

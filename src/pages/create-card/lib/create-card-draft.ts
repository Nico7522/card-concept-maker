import { Card, embeddedFormToCard } from '~/src/entities/card';
import {
  CardFormPageState,
  TransformationMode,
  patchCardForm,
} from '~/src/features/card-form';
import {
  Category,
  EffectDuration,
  Link,
  PassiveConditionActivation,
} from '~/src/shared/model';
import { buildGuestPreviewCard } from './build-guest-preview-card';

/** A draft older than this is not offered anymore */
export const CREATE_CARD_DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** One draft per account (or for guests) on this device */
export function getCreateCardDraftKey(uid: string | null): string {
  return `create-card:${uid ?? 'guest'}`;
}

/**
 * Content of the card creation page. The cards use the same format as the
 * saved cards, so they are restored with patchCardForm like on the update page.
 * The artworks are files: they are not kept.
 */
export interface CreateCardDraft {
  mainCard: Card;
  // The "Transformation?" checkbox relies on a linked card id that a draft
  // doesn't have yet, so the transformation state is kept on its own
  transformation: {
    mode: TransformationMode;
    selectedCardId: string | null;
    transformedCard: Card | null;
  } | null;
}

export interface CardGameData {
  categories: Category[];
  links: Link[];
  passiveConditionActivation: PassiveConditionActivation[];
  effectDuration: EffectDuration[];
}

/** Builds the draft from the forms, null when there is nothing to keep */
export function buildCreateCardDraft(
  state: CardFormPageState,
  gameData: CardGameData,
): CreateCardDraft | null {
  const mainForm = state.getNestedForm();
  if (!mainForm) return null;

  const toCard = (
    form: NonNullable<typeof mainForm>,
    standbyForms: NonNullable<typeof mainForm>[] = [],
    exchangeForm: NonNullable<typeof mainForm> | null = null,
  ) =>
    buildGuestPreviewCard(
      form,
      gameData.categories,
      gameData.links,
      gameData.passiveConditionActivation,
      standbyForms,
      exchangeForm,
    );

  const transformedForm = state.getTransformedForm();
  return {
    // With its standby skill or its exchange, and their forms, if it has one
    mainCard: toCard(
      mainForm,
      state.getStandbyForms(),
      state.getExchangeForm(),
    ),
    transformation: state.hasTransformation()
      ? {
          mode: state.transformationMode(),
          selectedCardId: state.selectedExistingCardId(),
          transformedCard: transformedForm ? toCard(transformedForm) : null,
        }
      : null,
  };
}

/**
 * Fills the main form and turns the transformation, the standby skill or the
 * exchange back on. The transformed card form, the standby forms and the 2nd
 * form of the exchange only exist once their section is rendered: call
 * restoreTransformedCard, restoreStandbyForms and restoreExchangeForm after the
 * next render.
 */
export function restoreMainCard(
  state: CardFormPageState,
  draft: CreateCardDraft,
  gameData: CardGameData,
): void {
  const mainForm = state.getNestedForm();
  if (!mainForm) return;

  patchCardForm(
    mainForm,
    draft.mainCard,
    gameData.categories,
    gameData.links,
    gameData.passiveConditionActivation,
    gameData.effectDuration,
  );

  if (draft.transformation) {
    // Checking the box shows the transformation section, as a click would
    mainForm.get('activeSkill')?.get('hasTransformation')?.setValue(true);
    state.hasTransformation.set(true);
    state.transformationMode.set(draft.transformation.mode);
    state.selectedExistingCardId.set(draft.transformation.selectedCardId);
  }

  // Restored content is not saved yet: it must count as unsaved changes
  state.cardForm.markAsDirty();
}

export function restoreTransformedCard(
  state: CardFormPageState,
  draft: CreateCardDraft,
  gameData: CardGameData,
): void {
  const transformedCard = draft.transformation?.transformedCard;
  const transformedForm = state.getTransformedForm();
  if (!transformedCard || !transformedForm) return;

  patchCardForm(
    transformedForm,
    transformedCard,
    gameData.categories,
    gameData.links,
    gameData.passiveConditionActivation,
    gameData.effectDuration,
  );
  state.transformedCardForm.markAsDirty();
}

/** Fills the forms of the standby forms (2nd and 3rd forms) */
export function restoreStandbyForms(
  state: CardFormPageState,
  draft: CreateCardDraft,
  gameData: CardGameData,
): void {
  const standbyCards = draft.mainCard.standby?.forms ?? [];
  const standbyForms = state.getStandbyForms();
  if (!standbyCards.length || !standbyForms.length) return;

  standbyForms.forEach((form, index) => {
    const standbyCard = standbyCards[index];
    if (!standbyCard) return;
    patchCardForm(
      form,
      embeddedFormToCard(standbyCard),
      gameData.categories,
      gameData.links,
      gameData.passiveConditionActivation,
      gameData.effectDuration,
    );
  });
  state.standbyCardForm.markAsDirty();
}

/** Fills the form of the 2nd form of the exchange */
export function restoreExchangeForm(
  state: CardFormPageState,
  draft: CreateCardDraft,
  gameData: CardGameData,
): void {
  const exchange = draft.mainCard.exchange;
  const exchangeForm = state.getExchangeForm();
  if (!exchange || !exchangeForm) return;

  patchCardForm(
    exchangeForm,
    embeddedFormToCard(exchange.form),
    gameData.categories,
    gameData.links,
    gameData.passiveConditionActivation,
    gameData.effectDuration,
  );
  state.exchangeCardForm.markAsDirty();
}

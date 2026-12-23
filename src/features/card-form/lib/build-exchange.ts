import { FormGroup } from '@angular/forms';
import { Exchange } from '~/src/entities/card';
import { CardForm } from '../model/card-form-interface';
import { buildEmbeddedForm, EmbeddedFormGameData } from './build-embedded-form';

/**
 * Builds the reversible exchange of a card from its first form and the form of
 * its 2nd form. Undefined when the card has none.
 * @param artwork - Saved artwork of the 2nd form
 */
export function buildExchange(
  mainForm: FormGroup<CardForm>,
  exchangeForm: FormGroup<CardForm> | null,
  gameData: EmbeddedFormGameData,
  artwork?: string | null,
): Exchange | undefined {
  const exchangeGroup = mainForm.controls.exchange;
  if (!exchangeGroup || !exchangeForm) return undefined;

  const { hasExchange, exchangeCondition, exchangeEffect } =
    exchangeGroup.getRawValue();
  if (!hasExchange) return undefined;

  return {
    condition: exchangeCondition,
    effect: exchangeEffect,
    form: buildEmbeddedForm(exchangeForm, gameData, artwork),
  };
}

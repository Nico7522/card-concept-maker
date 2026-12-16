import { FormGroup } from '@angular/forms';
import { Standby } from '~/src/entities/card';
import { CardForm } from './card-form-interface';
import { TransformationMode } from './transformation-mode.type';

export interface UpdateCardParams {
  baseCardId: string;
  mainForm: FormGroup<CardForm>;
  mainArtwork: FormData | null;
  currentArtwork: string | null;
  // Card linked as the transformed form before this update, if any
  previousTransformedCardId: string | null;
  // Standby skill of the card before this update, if any (its saved artworks)
  currentStandby: Standby | null;
  // Forms of the standby forms (empty without standby skill)
  standbyForms: FormGroup<CardForm>[];
  // Artwork picked for each standby form (0: 2nd form, 1: 3rd form)
  standbyArtworks: (FormData | null)[];
}

export interface UpdateCardWithTransformationParams extends UpdateCardParams {
  mode: TransformationMode;
  transformedCardId: string | null;
  transformedForm: FormGroup<CardForm> | null;
  transformedArtwork: FormData | null;
  currentTransformedArtwork: string | null;
}

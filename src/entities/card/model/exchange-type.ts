import { EmbeddedForm } from './embedded-form-type';

/**
 * Reversible exchange of a base card (tag mechanic): the card switches to its
 * 2nd form and back at will.
 * A card with an exchange has no transformation, standby skill or domain, and
 * neither does its 2nd form.
 */
export type Exchange = {
  // Both belong to the passive skill of the base card. They are only saved
  // here, and added to the passive skill when it is displayed.
  condition: string;
  effect: string;
  // 2nd form
  form: EmbeddedForm;
};

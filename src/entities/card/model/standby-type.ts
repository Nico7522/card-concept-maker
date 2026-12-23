import { EmbeddedForm } from './embedded-form-type';
import { SuperAttackIcon } from './super-attack-icon';

// Kind of finish skill. The key is what gets saved in Firestore, never the image path.
export type FinishSkillType = 'counterattack' | 'charge';

// Skill launched at the end of the standby (e.g. "Finish Effect (Charge)")
export type FinishSkill = {
  // Optional: absent when none is given
  name?: string;
  condition: string;
  effect: string;
  type: FinishSkillType;
  // Optional logo (ki blast, melee...), absent when none is chosen
  icon?: SuperAttackIcon;
};

/**
 * Standby skill of a base card. The card has 2 forms with one standby form,
 * 3 forms with two (the 3rd form needs 2 finish skills: the 2nd one leads to it).
 * Standby forms cannot have a standby skill or a transformation themselves.
 */
export type Standby = {
  condition: string;
  effect: string;
  // 1 or 2
  finishSkills: FinishSkill[];
  // 1 (2nd form) or 2 (2nd and 3rd forms)
  forms: EmbeddedForm[];
};

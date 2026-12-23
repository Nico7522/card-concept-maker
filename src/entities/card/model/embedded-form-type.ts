import { Character } from './character-type';
import { Passive } from './passive-type';
import { SuperAttack } from './super-attack-type';

/**
 * Other form of a card (standby form, exchange form): a whole card stored
 * inside the base card document. It has no creator, dates or visibility of its
 * own: they are the base card's.
 */
export type EmbeddedForm = {
  cardName: string;
  artwork?: string | null;
  characterInfo: Character;
  passiveDetails: Passive;
  superAttackInfo: SuperAttack;
};

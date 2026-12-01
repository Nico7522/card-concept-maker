import { Timestamp } from '@angular/fire/firestore';
import { Character } from './character-type';
import { Passive } from './passive-type';
import { SuperAttack } from './super-attack-type';

export interface Card {
  id?: string;
  artwork?: string | null;
  creatorName: string;
  creatorId: string;
  cardName: string;
  characterInfo: Character;
  passiveDetails: Passive;
  superAttackInfo: SuperAttack;
  // Set by Firestore (server time) when the card is created / last changed.
  // Optional: cards saved before these fields existed may not have them.
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

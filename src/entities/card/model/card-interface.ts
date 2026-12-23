import { Timestamp } from '@angular/fire/firestore';
import { Character } from './character-type';
import { Passive } from './passive-type';
import { SuperAttack } from './super-attack-type';
import { Standby } from './standby-type';
import { Exchange } from './exchange-type';

export interface Card {
  id?: string;
  artwork?: string | null;
  creatorName: string;
  creatorId: string;
  cardName: string;
  characterInfo: Character;
  passiveDetails: Passive;
  superAttackInfo: SuperAttack;
  // Standby skill and its forms. Optional: absent on cards without one and on
  // cards saved before it existed. Never set together with a transformation.
  standby?: Standby;
  // Reversible exchange and its 2nd form. Optional: absent on cards without one
  // and on cards saved before it existed. Never set together with a
  // transformation, a standby skill or a domain.
  exchange?: Exchange;
  // Set by Firestore (server time) when the card is created / last changed.
  // Optional: cards saved before these fields existed may not have them.
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  // Listed in the public gallery. Optional: set on cards created before this
  // field existed by a backfill script of the API.
  isPublic?: boolean;
  // Number of accounts that sent their Ki to the card (see features/send-ki).
  // 0 on creation. Optional: cards saved before this field existed get it
  // from a backfill script of the API.
  kiCount?: number;
}

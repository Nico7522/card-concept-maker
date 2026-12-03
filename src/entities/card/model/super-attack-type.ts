import { SuperAttackIcon } from './super-attack-icon';

export type SuperAttack = {
  superAttackName?: string;
  superAttackEffect: string;
  // Optional logos: absent on cards saved before they existed, or when none is chosen
  superAttackIcon?: SuperAttackIcon;
  ultraSuperAttackName?: string;
  ultraSuperAttackEffect: string;
  ultraSuperAttackIcon?: SuperAttackIcon;
  // Optional EX super attack: the card has one when exSuperAttackEffect is set.
  // Absent on cards saved before it existed and on cards without one.
  exSuperAttackName?: string;
  exSuperAttackCondition?: string;
  exSuperAttackEffect?: string;
  exSuperAttackIcon?: SuperAttackIcon;
} | null;

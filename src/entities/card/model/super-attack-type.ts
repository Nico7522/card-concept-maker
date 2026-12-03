import { SuperAttackIcon } from './super-attack-icon';

export type SuperAttack = {
  superAttackName?: string;
  superAttackEffect: string;
  // Optional logos: absent on cards saved before they existed, or when none is chosen
  superAttackIcon?: SuperAttackIcon;
  ultraSuperAttackName?: string;
  ultraSuperAttackEffect: string;
  ultraSuperAttackIcon?: SuperAttackIcon;
} | null;

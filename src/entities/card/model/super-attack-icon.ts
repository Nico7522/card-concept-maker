// Logo shown next to a super attack name (ki blast, melee...).
// The key is what gets saved in Firestore, never the image path.
export type SuperAttackIcon = 'ki-blast' | 'melee' | 'weapon' | 'other';

export const SUPER_ATTACK_ICONS: readonly {
  value: SuperAttackIcon;
  label: string;
  imageSrc: string;
}[] = [
  { value: 'ki-blast', label: 'Ki Blast', imageSrc: './sp_skill_icon_01.png' },
  { value: 'melee', label: 'Melee', imageSrc: './sp_skill_icon_02.png' },
  { value: 'weapon', label: 'Weapon', imageSrc: './sp_skill_icon_04.png' },
  { value: 'other', label: 'Other', imageSrc: './sp_skill_icon_etc.png' },
];

// Returns undefined for a missing or unknown key, so older cards show no logo
export function getSuperAttackIcon(icon: string | undefined | null) {
  return SUPER_ATTACK_ICONS.find((i) => i.value === icon);
}

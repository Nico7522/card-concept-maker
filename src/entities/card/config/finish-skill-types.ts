import { FinishSkillType } from '../model/standby-type';

// Label and image (drawn on the top left of the frame border, 30px high) of
// each finish skill type
export const FINISH_SKILL_TYPES: readonly {
  value: FinishSkillType;
  label: string;
  imageSrc: string;
  imageWidth: number;
}[] = [
  {
    value: 'counterattack',
    label: 'Finish Effect (Counterattack)',
    imageSrc: './finish_effect_counterattack.png',
    imageWidth: 206,
  },
  {
    value: 'charge',
    label: 'Finish Effect (Charge)',
    imageSrc: './finish_effect_charge.png',
    imageWidth: 193,
  },
];

// Returns undefined for a missing or unknown key
export function getFinishSkillType(type: string | undefined | null) {
  return FINISH_SKILL_TYPES.find((t) => t.value === type);
}

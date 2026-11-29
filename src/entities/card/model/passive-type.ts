export type Passive = {
  name: string;
  passive: {
    passiveConditionActivation: string;
    // secondImageSrc: optional second logo (absent on cards saved before it existed)
    effect: { description: string; imageSrc: string; secondImageSrc?: string }[];
  }[];
} | null;

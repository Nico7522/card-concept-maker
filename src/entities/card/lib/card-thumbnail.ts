import { Card } from '../model/card-interface';

/** What a card thumbnail shows, outside of the card's own texts */
export interface CardThumbnail {
  artworkUrl: string;
  rarityIcon: string;
  rarityLabel: 'LR' | 'UR';
  classIcon: string | null;
  typeLabel: string;
  typeColor: string;
  hasTransformation: boolean;
}

const DEFAULT_ARTWORK = '/com_bg.png';

const TYPE_COLORS: Record<string, string> = {
  agl: 'var(--dokkan-agl)',
  teq: 'var(--dokkan-teq)',
  int: 'var(--dokkan-int)',
  str: 'var(--dokkan-str)',
  phy: 'var(--dokkan-phy)',
};

/** Artwork, rarity, class and type of a card, for its thumbnail in a list */
export function getCardThumbnail(card: Card, apiUrl: string): CardThumbnail {
  const info = card.characterInfo;
  const activeSkill = info?.activeSkill;
  const isLegendary = !!info?.isLegendaryCharacter;

  return {
    artworkUrl: card.artwork ? `${apiUrl}/${card.artwork}` : DEFAULT_ARTWORK,
    rarityIcon: isLegendary ? '/cha_rare_sm_lr.png' : '/cha_rare_sm_ur.png',
    rarityLabel: isLegendary ? 'LR' : 'UR',
    classIcon:
      info?.class && info?.type ? `/${info.class}${info.type}.png` : null,
    typeLabel:
      info?.class && info?.type
        ? `${info.class} ${info.type.toUpperCase()}`
        : '',
    typeColor:
      (info?.type && TYPE_COLORS[info.type]) || 'var(--logo-line-strong)',
    hasTransformation: !!(
      activeSkill?.transformedCardId || activeSkill?.baseCardId
    ),
  };
}

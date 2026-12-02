import { Card } from '../model/card-interface';
import { CardThumbnail, getCardThumbnail } from './card-thumbnail';

export interface CardTileStat {
  label: 'ATK' | 'DEF' | 'HP';
  value: number;
  // Bar width, relative to the best of the listed cards for this stat
  percent: number;
}

export interface CardTile extends CardThumbnail {
  card: Card;
  stats: CardTileStat[];
  visibleCategories: string[];
  hiddenCategoriesCount: number;
}

const VISIBLE_CATEGORIES = 3;
// A bar is never fully empty, so a low stat stays visible
const MIN_BAR_PERCENT = 3;

function toPercent(value: number, max: number): number {
  if (max <= 0) return MIN_BAR_PERCENT;
  return Math.max(MIN_BAR_PERCENT, Math.round((value / max) * 100));
}

/**
 * Prepares the data displayed by each row of a card list (My Cards, gallery),
 * so the template stays free of logic.
 */
export function buildCardTiles(cards: Card[], apiUrl: string): CardTile[] {
  const maxOf = (pick: (card: Card) => number | undefined) =>
    Math.max(0, ...cards.map((card) => pick(card) ?? 0));
  const maxAttack = maxOf((card) => card.characterInfo?.stats.attack);
  const maxDefense = maxOf((card) => card.characterInfo?.stats.defense);
  const maxHp = maxOf((card) => card.characterInfo?.stats.hp);

  return cards.map((card) => {
    const info = card.characterInfo;
    const stats = info?.stats;
    const categories = info?.categories ?? [];

    return {
      card,
      ...getCardThumbnail(card, apiUrl),
      stats: [
        { label: 'ATK', value: stats?.attack ?? 0, percent: toPercent(stats?.attack ?? 0, maxAttack) },
        { label: 'DEF', value: stats?.defense ?? 0, percent: toPercent(stats?.defense ?? 0, maxDefense) },
        { label: 'HP', value: stats?.hp ?? 0, percent: toPercent(stats?.hp ?? 0, maxHp) },
      ],
      visibleCategories: categories.slice(0, VISIBLE_CATEGORIES),
      hiddenCategoriesCount: Math.max(0, categories.length - VISIBLE_CATEGORIES),
    };
  });
}

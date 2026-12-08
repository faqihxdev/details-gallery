import type { CardMeta } from './types';
import { meta as safeTriangle } from './safe-triangle/meta';
import { meta as tooltipWarmup } from './tooltip-warmup/meta';
import { meta as dragDeadZone } from './drag-dead-zone/meta';
import { meta as interruptibleMotion } from './interruptible-motion/meta';
import { meta as generousHitTargets } from './generous-hit-targets/meta';
import { meta as undoOverConfirm } from './undo-over-confirm/meta';
import { meta as optimisticUpdates } from './optimistic-updates/meta';
import { meta as forgivingInputs } from './forgiving-inputs/meta';
import { meta as skeletonScreens } from './skeleton-screens/meta';

/** Deck order: the details people are least likely to have met come first. */
export const DECK: readonly CardMeta[] = [
  safeTriangle,
  tooltipWarmup,
  dragDeadZone,
  interruptibleMotion,
  generousHitTargets,
  undoOverConfirm,
  optimisticUpdates,
  forgivingInputs,
  skeletonScreens,
];

export function getCard(slug: string): CardMeta | undefined {
  return DECK.find((card) => card.slug === slug);
}

export function getAdjacentCards(slug: string): {
  prev: CardMeta | null;
  next: CardMeta | null;
} {
  const index = DECK.findIndex((card) => card.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? DECK[index - 1] : null,
    next: index < DECK.length - 1 ? DECK[index + 1] : null,
  };
}

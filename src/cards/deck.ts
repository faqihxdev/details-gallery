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
import { meta as anchoredMotion } from './anchored-motion/meta';
import { meta as patientValidation } from './patient-validation/meta';
import { meta as busyButtons } from './busy-buttons/meta';
import { meta as scrollMemory } from './scroll-memory/meta';
import { meta as focusReturn } from './focus-return/meta';
import { meta as stillCarousels } from './still-carousels/meta';
import { meta as oneTimeCodes } from './one-time-codes/meta';
import { meta as latestResults } from './latest-results/meta';
import { meta as delayedSpinners } from './delayed-spinners/meta';
import { meta as enabledSubmit } from './enabled-submit/meta';
import { meta as keptDrafts } from './kept-drafts/meta';
import { meta as imeSafeEnter } from './ime-safe-enter/meta';
import { meta as timeoutWarnings } from './timeout-warnings/meta';
import { meta as hoverablePopovers } from './hoverable-popovers/meta';
import { meta as steadyCaret } from './steady-caret/meta';

/** Deck order: the details people are least likely to have met come first. */
export const DECK: readonly CardMeta[] = [
  safeTriangle,
  tooltipWarmup,
  imeSafeEnter,
  dragDeadZone,
  interruptibleMotion,
  steadyCaret,
  generousHitTargets,
  undoOverConfirm,
  hoverablePopovers,
  optimisticUpdates,
  forgivingInputs,
  keptDrafts,
  skeletonScreens,
  anchoredMotion,
  patientValidation,
  busyButtons,
  timeoutWarnings,
  scrollMemory,
  latestResults,
  delayedSpinners,
  focusReturn,
  oneTimeCodes,
  enabledSubmit,
  stillCarousels,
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

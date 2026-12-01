import type { ExhibitMeta } from './types';
import { meta as safeTriangle } from './safe-triangle/meta';
import { meta as tooltipWarmup } from './tooltip-warmup/meta';
import { meta as dragDeadZone } from './drag-dead-zone/meta';
import { meta as interruptibleMotion } from './interruptible-motion/meta';
import { meta as generousHitTargets } from './generous-hit-targets/meta';
import { meta as undoOverConfirm } from './undo-over-confirm/meta';
import { meta as optimisticUpdates } from './optimistic-updates/meta';
import { meta as forgivingInputs } from './forgiving-inputs/meta';
import { meta as skeletonScreens } from './skeleton-screens/meta';

/** Catalog order: the details people are least likely to have met come first. */
export const EXHIBITS: readonly ExhibitMeta[] = [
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

export function getExhibitBySlug(slug: string): ExhibitMeta | undefined {
  return EXHIBITS.find((exhibit) => exhibit.slug === slug);
}

export function getAdjacentExhibits(slug: string): {
  prev: ExhibitMeta | null;
  next: ExhibitMeta | null;
} {
  const index = EXHIBITS.findIndex((exhibit) => exhibit.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? EXHIBITS[index - 1] : null,
    next: index < EXHIBITS.length - 1 ? EXHIBITS[index + 1] : null,
  };
}

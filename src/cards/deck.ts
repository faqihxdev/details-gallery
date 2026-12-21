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
import { meta as editableSuggestions } from './editable-suggestions/meta';
import { meta as editInPlace } from './edit-in-place/meta';
import { meta as softLimits } from './soft-limits/meta';
import { meta as scrollSafeNumbers } from './scroll-safe-numbers/meta';
import { meta as typeToSelect } from './type-to-select/meta';
import { meta as thumbReach } from './thumb-reach/meta';
import { meta as unobscuredFocus } from './unobscured-focus/meta';
import { meta as keyboardReordering } from './keyboard-reordering/meta';
import { meta as actionsWithoutHover } from './actions-without-hover/meta';
import { meta as oneNameField } from './one-name-field/meta';
import { meta as notColourAlone } from './not-colour-alone/meta';
import { meta as dragSafeBackdrops } from './drag-safe-backdrops/meta';
import { meta as dirtyDialogGuard } from './dirty-dialog-guard/meta';
import { meta as literalUsernames } from './literal-usernames/meta';
import { meta as skipLink } from './skip-link/meta';
import { meta as roomForErrors } from './room-for-errors/meta';
import { meta as backClosesPreviews } from './back-closes-previews/meta';
import { meta as twoStepBackspace } from './two-step-backspace/meta';
import { meta as keyboardAwareSheets } from './keyboard-aware-sheets/meta';
import { meta as sliderPrecision } from './slider-precision/meta';
import { meta as accentFreeSearch } from './accent-free-search/meta';
import { meta as scrollEdgeShadows } from './scroll-edge-shadows/meta';
import { meta as naturalSorting } from './natural-sorting/meta';
import { meta as safeFileDrop } from './safe-file-drop/meta';
import { meta as messageDirection } from './message-direction/meta';

/**
 * Ranked order: nearest Cost 4, Miss 4 first, as in docs/card-scores.md. Ties go to the higher
 * Cost, then to the detail whose kind of screen more apps have. The skill for agents uses it.
 */
export const RANKED: readonly CardMeta[] = [
  unobscuredFocus,
  keptDrafts,
  imeSafeEnter,
  timeoutWarnings,
  keyboardReordering,
  generousHitTargets,
  focusReturn,
  actionsWithoutHover,
  oneNameField,
  notColourAlone,
  forgivingInputs,
  hoverablePopovers,
  steadyCaret,
  editableSuggestions,
  safeTriangle,
  scrollSafeNumbers,
  dragSafeBackdrops,
  dirtyDialogGuard,
  literalUsernames,
  skipLink,
  roomForErrors,
  backClosesPreviews,
  twoStepBackspace,
  keyboardAwareSheets,
  sliderPrecision,
  accentFreeSearch,
  scrollEdgeShadows,
  naturalSorting,
  safeFileDrop,
  messageDirection,
  undoOverConfirm,
  patientValidation,
  scrollMemory,
  enabledSubmit,
  thumbReach,
  skeletonScreens,
  editInPlace,
  oneTimeCodes,
  stillCarousels,
  softLimits,
  typeToSelect,
  busyButtons,
  delayedSpinners,
  interruptibleMotion,
  tooltipWarmup,
  dragDeadZone,
  optimisticUpdates,
  latestResults,
  anchoredMotion,
];

/** The owner's picks open the deck, so a first look lands on details people recognise at a glance. */
const FEATURED: readonly CardMeta[] = [safeTriangle, scrollMemory, thumbReach, skeletonScreens, tooltipWarmup];

/** What people see: the gallery, card numbers and Previous and Next follow this order. */
export const DECK: readonly CardMeta[] = [...FEATURED, ...RANKED.filter((card) => !FEATURED.includes(card))];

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

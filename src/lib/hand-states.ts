/** Scripted events never match these pseudo-classes, so in a demo the hand sets the attribute and the selectors answer to both. */
export const STATES = { hover: 'data-hand-over', active: 'data-hand-down', 'focus-visible': 'data-hand-focus' } as const;

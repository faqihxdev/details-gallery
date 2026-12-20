export interface Task {
  id: string;
  title: string;
}

export const TASKS: readonly Task[] = [
  { id: 'flights', title: 'Book flights' },
  { id: 'maya', title: 'Reply to Maya' },
  { id: 'rent', title: 'Pay rent' },
  { id: 'passport', title: 'Renew passport' },
];

/** Pixels a press on a handle may wander before it becomes a drag. */
export const DEAD_ZONE = 6;

/** How long a moved row takes to slide into its new place, in ms. */
export const SETTLE_MS = 280;

const KEY_NAMES: Record<string, string> = {
  ' ': 'Space',
  Enter: 'Enter',
  ArrowUp: 'Up Arrow',
  ArrowDown: 'Down Arrow',
  ArrowLeft: 'Left Arrow',
  ArrowRight: 'Right Arrow',
};

/** The name a key is spoken by, or null for a key a person would not try to move a row with. */
export const keyName = (key: string): string | null => KEY_NAMES[key] ?? null;

export const at = (index: number, count: number) => `position ${index + 1} of ${count}`;

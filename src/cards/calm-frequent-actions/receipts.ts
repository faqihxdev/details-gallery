export interface Kind {
  name: string;
  /** The letter that picks it while a menu is open. */
  key: string;
  /** Path data for a 16 px icon. */
  icon: string;
}

export const KINDS: readonly Kind[] = [
  { name: 'Food', key: 'f', icon: 'M5 2.5v11M3 2.5v3a2 2 0 0 0 4 0v-3M11 13.5v-11c-1.6 1-2.2 3-2 5.5h2' },
  { name: 'Travel', key: 't', icon: 'M4 2.5h8v8.5H4ZM4 7.5h8M5.5 11 4 13.5M10.5 11l1.5 2.5' },
  { name: 'Office', key: 'o', icon: 'M2.5 5.5h11v7.5h-11ZM6 5.5V3h4v2.5M2.5 9h11' },
];

export interface Receipt {
  id: string;
  name: string;
  amount: string;
  /** What the tray files it under, as an index into KINDS. */
  fits: number;
}

export const RECEIPTS: readonly Receipt[] = [
  { id: 'noodles', name: 'Noodle lunch', amount: '$8.50', fits: 0 },
  { id: 'train', name: 'Airport train', amount: '$12.00', fits: 1 },
  { id: 'paper', name: 'Printer paper', amount: '$6.90', fits: 2 },
  { id: 'coffee', name: 'Team coffee', amount: '$14.20', fits: 0 },
  { id: 'taxi', name: 'Night taxi', amount: '$31.00', fits: 1 },
  { id: 'lamp', name: 'Desk lamp', amount: '$45.00', fits: 2 },
];

/** How long the Without menu takes to arrive and to leave, in ms: the lengths usually given for a popup. */
export const MOTION = { open: 300, close: 200 } as const;

/** All the motion there is in filing every receipt once, which fills the meter. */
export const MOTION_TOTAL = RECEIPTS.length * (MOTION.open + MOTION.close);

/** Pauses in the tray's run, in ms, the same in both cards: to find the category, and to reach the next receipt. */
export const PACE = { start: 400, find: 340, next: 180 } as const;

/** 1.2 s, and 0 s for none. */
export const seconds = (ms: number): string => (ms < 1 ? '0 s' : `${(ms / 1000).toFixed(1)} s`);

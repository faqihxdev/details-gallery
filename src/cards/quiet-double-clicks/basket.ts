export const ITEM = { name: 'Oat biscuits', price: 3, start: 2, min: 1, max: 5 } as const;

export const GIFT_PRICE = 1;

/** The tray's presses: enough to reach the limit from the start, and three more. */
export const PRESSES = ITEM.max - ITEM.start + 3;

export const pounds = (n: number): string => `£${n}`;

export const quoted = (text: string): string => `‘${text.length > 24 ? `${text.slice(0, 23)}…` : text}’`;

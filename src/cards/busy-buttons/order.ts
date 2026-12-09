export const REQUEST_MS = 1500;

/** How long the button shows the result, still ignoring presses, before it offers another order. */
export const DONE_MS = 900;

export const VISIBLE_ORDERS = 3;

export const ITEM = { name: 'Ceramic mug', quantity: 1, pence: 1800 };

export const money = (pence: number): string => `£${(pence / 100).toFixed(2)}`;

export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;

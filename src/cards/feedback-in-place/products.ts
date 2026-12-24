export type Mode = 'corner' | 'place';

export interface Product {
  id: string;
  name: string;
  size: string;
}

/** How long “Added” shows, on the button and in the corner alike. */
export const ANSWER_MS = 2000;

/** How many messages the corner stacks before the oldest is hidden behind the rest. */
export const STACKED = 3;

export const PRODUCTS: readonly Product[] = [
  { id: 'tomatoes', name: 'Tomatoes', size: '500 g' },
  { id: 'basil', name: 'Basil', size: '30 g' },
  { id: 'mozzarella', name: 'Mozzarella', size: '125 g' },
  { id: 'olive-oil', name: 'Olive oil', size: '500 ml' },
  { id: 'sourdough', name: 'Sourdough', size: '1 loaf' },
];

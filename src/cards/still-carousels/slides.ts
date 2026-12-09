export type Shape = 'plate' | 'parcel' | 'lamp' | 'letter';

export interface Slide {
  id: string;
  heading: string;
  text: string;
  action: string;
  shape: Shape;
}

export const SLIDES: Slide[] = [
  {
    id: 'tableware',
    heading: 'Spring tableware',
    text: 'Plates, bowls and mugs in four new glazes, made to stack.',
    action: 'See tableware',
    shape: 'plate',
  },
  {
    id: 'delivery',
    heading: 'Free delivery this week',
    text: 'On every order over £30 placed before Sunday night.',
    action: 'Read the terms',
    shape: 'parcel',
  },
  {
    id: 'lamps',
    heading: 'Lamps for long evenings',
    text: 'Warm, dimmable light for a reading corner or a desk.',
    action: 'Shop lamps',
    shape: 'lamp',
  },
  {
    id: 'letter',
    heading: 'One letter a month',
    text: 'New pieces and the stories behind them. Leave any time.',
    action: 'Sign up',
    shape: 'letter',
  },
];

/** How long the Without card shows each slide before it moves on by itself. */
export const ADVANCE_MS = 4000;

/** A press that lands this soon after a slide changed by itself was aimed at the slide before. */
export const MISS_MS = 1000;

export const SLIDE_MS = 420;

export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

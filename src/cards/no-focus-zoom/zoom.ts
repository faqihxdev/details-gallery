/** The drawn iPhone's page is laid out at a real iPhone's width in CSS px, then the whole phone is scaled to the card. */
export const PAGE = 390;

/** The page's side margins. Find ends where the right one begins. */
export const MARGIN = 16;

/** Safari on the iPhone zooms until the text in the focused field looks this big, in px. */
export const LEGIBLE = 16;

export const zoomFor = (textPx: number) => LEGIBLE / textPx;

export const times = (scale: number) => `${Number(scale.toFixed(2))}×`;

export const TEXT = { min: 12, max: 16, start: 13 } as const;

/** What the tray types, and its pace in ms. */
export const SAMPLE = 'Elm Hill';
export const PACE = { start: 420, tap: 260, look: 900, key: 80, slide: 800, find: 420 };

export const MARKETS = [
  { name: 'Riverside market', day: 'Saturday', far: '0.4 km' },
  { name: 'Old Mill market', day: 'Sunday', far: '1.2 km' },
  { name: 'Station market', day: 'Friday', far: '2.1 km' },
] as const;

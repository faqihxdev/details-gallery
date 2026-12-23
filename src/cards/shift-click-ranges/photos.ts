/** Which drawing a tile shows; see Picture.svelte. */
export type Drawing = 'sea' | 'hills' | 'sun' | 'house' | 'chat' | 'list' | 'chart';

export interface Photo {
  id: string;
  drawing: Drawing;
  time: string;
  screenshot: boolean;
}

const photo = (time: string, drawing: Drawing): Photo => ({ id: time.replace(':', ''), drawing, time, screenshot: false });
const SCREENS: readonly Drawing[] = ['chat', 'list', 'chart', 'list', 'chat'];

const SCREENSHOTS: readonly Photo[] = Array.from({ length: 12 }, (_, i) => ({
  ...photo(`09:${41 + i}`, SCREENS[i % SCREENS.length]),
  screenshot: true,
}));

/** The album in the order it is on screen: twelve screenshots in a row, with photos either side. */
export const PHOTOS: readonly Photo[] = [
  photo('08:12', 'sea'),
  photo('08:15', 'hills'),
  photo('08:31', 'sun'),
  photo('08:40', 'house'),
  ...SCREENSHOTS,
  photo('11:05', 'hills'),
  photo('11:20', 'sea'),
  photo('11:48', 'house'),
  photo('12:02', 'sun'),
];

export const WANTED = SCREENSHOTS.map((item) => item.id);

export const nameOf = (item: Photo): string => `${item.screenshot ? 'Screenshot' : 'Photo'}, ${item.time}`;

/** Every photo from one to the other, both included, whichever comes first. */
export function between(from: string, to: string): Photo[] {
  const ends = [from, to].map((id) => PHOTOS.findIndex((item) => item.id === id));
  return PHOTOS.slice(Math.min(...ends), Math.max(...ends) + 1);
}

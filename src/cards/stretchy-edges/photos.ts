/** Which drawing a photo shows; see Photo.svelte. */
export type Scene = 'beach' | 'roofs' | 'castle' | 'bridge' | 'tram';

export const PHOTOS: readonly { name: string; scene: Scene }[] = [
  { name: 'Beach', scene: 'beach' },
  { name: 'Rooftops', scene: 'roofs' },
  { name: 'Castle', scene: 'castle' },
  { name: 'Bridge', scene: 'bridge' },
  { name: 'Tram', scene: 'tram' },
];

export const LAST = PHOTOS.length - 1;
/** The photo the strip opens on, with the last one already showing beside it. */
export const OPENING = LAST - 1;

export type Mode = 'leave' | 'close';

/** Which drawing a photo shows; see Scene.svelte. */
export type SceneKind = 'gate' | 'bamboo' | 'river' | 'house' | 'hill' | 'lanterns';

export interface Photo {
  name: string;
  scene: SceneKind;
}

export interface Album {
  slug: string;
  title: string;
  photos: Photo[];
}

export const ALBUMS: Album[] = [
  {
    slug: 'kyoto',
    title: 'Kyoto',
    photos: [
      { name: 'Temple gate', scene: 'gate' },
      { name: 'Bamboo path', scene: 'bamboo' },
      { name: 'River at dusk', scene: 'river' },
      { name: 'Tea house', scene: 'house' },
      { name: 'Maple hill', scene: 'hill' },
      { name: 'Night market', scene: 'lanterns' },
    ],
  },
  {
    slug: 'lisbon',
    title: 'Lisbon',
    photos: [
      { name: 'Harbour', scene: 'river' },
      { name: 'Rooftops', scene: 'house' },
      { name: 'Castle hill', scene: 'hill' },
      { name: 'Street party', scene: 'lanterns' },
    ],
  },
];

/** One entry in the phone's history: the album list, an album, or an album with a photo open. */
export interface Entry {
  album: number | null;
  photo: number | null;
}

/** The card opens in the first album, one step in from the album list. */
export const START: Entry[] = [
  { album: null, photo: null },
  { album: 0, photo: null },
];

export const HOST = 'pics.example';

export function entryLabel(entry: Entry): string {
  if (entry.album === null) return 'Albums';
  if (entry.photo === null) return ALBUMS[entry.album].title;
  return `Photo ${entry.photo + 1}`;
}

/** The path after the host: what the address bar shows for an entry. */
export function entryPath(entry: Entry): string {
  if (entry.album === null) return '/';
  const path = `/${ALBUMS[entry.album].slug}`;
  return entry.photo === null ? path : `${path}?photo=${entry.photo + 1}`;
}

export const photos = (n: number): string => (n === 1 ? '1 photo' : `${n} photos`);

export interface Tile {
  id: string;
  label: string;
  /** Stroked paths on a 16 x 16 grid */
  paths: string[];
}

/** Radius, in px, a press may wander before it counts as a drag. */
export const DEAD_ZONE = 8;

export const TILES: readonly Tile[] = [
  {
    id: 'notes',
    label: 'Notes',
    paths: ['M4 2.75h8v10.5H4Z', 'M6.2 6h3.6M6.2 8.4h3.6M6.2 10.8h2'],
  },
  {
    id: 'photos',
    label: 'Photos',
    paths: ['M2.75 3.75h10.5v8.5H2.75Z', 'M2.75 10.5l3-2.9 2.5 2.4 1.7-1.6 3.3 3.1'],
  },
  {
    id: 'maps',
    label: 'Maps',
    paths: [
      'M8 13.6s4-3.6 4-6.9a4 4 0 0 0-8 0c0 3.3 4 6.9 4 6.9Z',
      'M6.5 6.6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    ],
  },
  {
    id: 'music',
    label: 'Music',
    paths: [
      'M6.2 11.6V3.9l6-1.3v7.7',
      'M2.8 11.6a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0',
      'M8.8 10.3a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0',
    ],
  },
];

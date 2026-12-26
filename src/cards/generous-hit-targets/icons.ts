export interface BarIcon {
  id: 'flip' | 'zoom' | 'night' | 'frame' | 'star';
  label: string;
  /** Stroked paths on a 16 x 16 grid */
  paths: string[];
}

/** Reach added on every side of a 16px glyph: 16 + 2 x 14 = 44px. */
export const PAD_REACH = 14;

export const STAR = 'M8 2.3l1.75 3.6 3.95.55-2.87 2.77.69 3.93L8 11.3l-3.52 1.85.69-3.93L2.3 6.45l3.95-.55Z';

export const BAR_ICONS: readonly BarIcon[] = [
  { id: 'flip', label: 'Flip', paths: ['M8 2.5v11', 'M5.5 4.5v7H2Z', 'M10.5 4.5v7H14Z'] },
  {
    id: 'zoom',
    label: 'Zoom',
    paths: ['M7 2.75a4.25 4.25 0 1 0 0 8.5a4.25 4.25 0 1 0 0-8.5Z', 'M10.1 10.1l3.15 3.15', 'M7 5.4v3.2M5.4 7h3.2'],
  },
  { id: 'night', label: 'Night', paths: ['M13.75 8.6A5.8 5.8 0 1 1 7.4 2.25a4.5 4.5 0 0 0 6.35 6.35Z'] },
  { id: 'frame', label: 'Frame', paths: ['M2.75 2.75h10.5v10.5H2.75Z', 'M5.5 5.5h5v5h-5Z'] },
  { id: 'star', label: 'Star', paths: [STAR] },
];

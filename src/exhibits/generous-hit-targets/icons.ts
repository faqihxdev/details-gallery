export interface TrayIcon {
  id: string;
  label: string;
  /** Stroked paths on a 16 x 16 grid */
  paths: string[];
}

/** Reach added on every side of a 16px glyph: 16 + 2 x 14 = 44px. */
export const PAD_REACH = 14;

export const TRAY_ICONS: readonly TrayIcon[] = [
  { id: 'bookmark', label: 'Bookmark', paths: ['M4.5 2.75h7v10.5L8 10.6l-3.5 2.65Z'] },
  {
    id: 'pin',
    label: 'Pin',
    paths: ['M5.5 2.75h5', 'M6.4 2.75v3.4L4.6 8.9h6.8L9.6 6.15v-3.4', 'M8 8.9v4.6'],
  },
  {
    id: 'star',
    label: 'Star',
    paths: [
      'M8 2.3l1.75 3.6 3.95.55-2.87 2.77.69 3.93L8 11.3l-3.52 1.85.69-3.93L2.3 6.45l3.95-.55Z',
    ],
  },
  {
    id: 'mute',
    label: 'Mute',
    paths: ['M2.75 6.25h2.1L8 3.6v8.8L4.85 9.75h-2.1Z', 'M10.7 6.3l3 3.4M13.7 6.3l-3 3.4'],
  },
  {
    id: 'archive',
    label: 'Archive',
    paths: ['M2.75 3.5h10.5v2.75H2.75Z', 'M3.75 6.25v6.25h8.5V6.25', 'M6.6 8.9h2.8'],
  },
];

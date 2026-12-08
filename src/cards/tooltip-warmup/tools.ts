export interface Tool {
  id: string;
  label: string;
  /** Stroked paths on a 16 x 16 grid */
  paths: string[];
}

/** How long a pointer must rest on a tool before its label shows. */
export const WARMUP_MS = 450;

/** How long the group stays warm after the pointer leaves. */
export const COOLDOWN_MS = 350;

export const TOOLS: readonly Tool[] = [
  {
    id: 'bold',
    label: 'Bold',
    paths: ['M5 3h3.6a2.4 2.4 0 0 1 0 4.8H5Z', 'M5 7.8h4.3a2.6 2.6 0 0 1 0 5.2H5Z'],
  },
  { id: 'italic', label: 'Italic', paths: ['M7 3h4.5M4.5 13H9M9.4 3 6.6 13'] },
  {
    id: 'link',
    label: 'Link',
    paths: [
      'M6.9 9.1a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.8.8',
      'M9.1 6.9a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.8-.8',
    ],
  },
  {
    id: 'image',
    label: 'Image',
    paths: [
      'M2.75 3.5h10.5v9H2.75Z',
      'M2.75 10.6l3-2.9 2.5 2.4 1.7-1.6 3.3 3.1',
      'M10.1 6.2a.7.7 0 1 0 1.4 0 .7.7 0 1 0-1.4 0',
    ],
  },
  {
    id: 'list',
    label: 'List',
    paths: ['M6 4.5h7M6 8h7M6 11.5h7', 'M3 4.5h.01M3 8h.01M3 11.5h.01'],
  },
  { id: 'code', label: 'Code', paths: ['M5.5 4.5 2.5 8l3 3.5M10.5 4.5l3 3.5-3 3.5'] },
];

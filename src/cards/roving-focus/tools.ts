export type ToolId =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'highlight'
  | 'centre'
  | 'space'
  | 'smaller'
  | 'larger'
  | 'clear';

interface Tool {
  id: ToolId;
  name: string;
  /** Drawn in a 16 by 16 box. */
  icon: string;
}

export const TOOLS: readonly Tool[] = [
  { id: 'bold', name: 'Bold', icon: 'M4.8 3h3.8a2.4 2.4 0 0 1 0 4.9H4.8ZM4.8 7.9h4.4a2.55 2.55 0 0 1 0 5.1H4.8Z' },
  { id: 'italic', name: 'Italic', icon: 'M7 3h4.6M4.4 13H9M9.4 3 6.6 13' },
  { id: 'underline', name: 'Underline', icon: 'M4.5 2.6v4.3a3.5 3.5 0 0 0 7 0V2.6M4 13.4h8' },
  {
    id: 'strike',
    name: 'Strikethrough',
    icon: 'M11 4.7C10.6 3.5 9.5 2.8 8 2.8c-1.8 0-3 .9-3 2.3 0 .8.4 1.4 1.1 1.8M2.8 8.2h10.4M10.5 9.7c.3.3.5.8.5 1.3 0 1.3-1.2 2.2-3 2.2-1.6 0-2.8-.7-3.2-2',
  },
  { id: 'highlight', name: 'Highlight', icon: 'M9.8 2.4 13 5.6 7.4 11.2H4.2V8ZM2.8 13.8h10.4' },
  { id: 'centre', name: 'Centre', icon: 'M2.8 3.5h10.4M5.2 6.5h5.6M2.8 9.5h10.4M5.2 12.5h5.6' },
  { id: 'space', name: 'Wider lines', icon: 'M3.6 3v10M2 4.6 3.6 3l1.6 1.6M2 11.4 3.6 13l1.6-1.6M8 3.8h5.4M8 8h5.4M8 12.2h5.4' },
  { id: 'smaller', name: 'Smaller text', icon: 'M1.8 12.8 5.4 3.4 9 12.8M3 9.8h4.8M10.6 5.4h3.8' },
  { id: 'larger', name: 'Larger text', icon: 'M1.8 12.8 5.4 3.4 9 12.8M3 9.8h4.8M10.6 5.4h3.8M12.5 3.5v3.8' },
  { id: 'clear', name: 'Clear styles', icon: 'M2.6 3.2h8.2M6.7 3.2 5.2 12.8M9.6 9.4l3.8 3.8M13.4 9.4l-3.8 3.8' },
];

/** The sizes Smaller text and Larger text step through, in px. */
export const SIZES: readonly number[] = [14, 16, 18, 20];
export const START_SIZE = 1;

export const TITLE = 'Street party on 14 March';
export const TEXT = 'Bring a chair and something to share. Music from 6 pm, and the road opens again at 10.';

/** The button an arrow key, Home or End leads to, or undefined for any other key. The ends join up. */
export function nextTool(key: string, from: number): number | undefined {
  const last = TOOLS.length - 1;
  switch (key) {
    case 'ArrowRight':
      return from === last ? 0 : from + 1;
    case 'ArrowLeft':
      return from === 0 ? last : from - 1;
    case 'Home':
      return 0;
    case 'End':
      return last;
  }
}

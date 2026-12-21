export type Mode = 'pinned' | 'riding';

/** The drawn phone's screen, in the units the phone is drawn in. */
export const SCREEN = { width: 176, height: 364 } as const;

/** The drawn keyboard's height, from the bottom of the screen. */
export const KEYBOARD = 150;

/** The sheet, and where its field ends, from the sheet's top. */
export const SHEET = { height: 150, fieldBottom: 90 } as const;

/**
 * Without, the browser slides the whole page up just far enough to show the focused field
 * above the keyboard, as Safari and Chrome do, and the button under the field stays covered.
 */
export const PAN = SCREEN.height - SHEET.height + SHEET.fieldBottom + 6 - (SCREEN.height - KEYBOARD);

export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] as const;

/** What the tray types, and its pace in ms. */
export const SAMPLE = 'see you at the tram stop';
export const PACE = { start: 520, key: 70, look: 700, close: 650, post: 380 };

/** The comments already under the post. */
export const COMMENTS = [
  { name: 'Ana', text: 'Love the yellow tram!' },
  { name: 'Rui', text: 'Pastéis after?' },
];

export type Action = 'archive' | 'star';

const KEYS: Record<string, Action> = { e: 'archive', s: 'star' };

export interface Message {
  id: string;
  from: string;
  subject: string;
  starred: boolean;
}

export const INBOX: readonly Message[] = [
  { id: 'maya', from: 'Maya Chen', subject: 'Lunch on Friday?', starred: false },
  { id: 'leo', from: 'Leo Park', subject: 'Invoice for March', starred: false },
  { id: 'priya', from: 'Priya Nair', subject: 'Photos from Sunday', starred: false },
  { id: 'sam', from: 'Sam Ortiz', subject: 'New desk plan', starred: false },
];

/** What the tray types into both replies. */
export const REPLY = 'See you there';

/** The tray's pace, in ms. */
export const PACE = { start: 400, key: 190 } as const;

/** Inputs that take no typing, so a shortcut can still work while one of them has focus. */
const NO_TEXT = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit']);

/** Whether the key press is on its way into something that takes text, or picks by letter as a select does. */
export function isTyping(e: KeyboardEvent): boolean {
  // Outside a web component e.target is the component itself. The path starts at the field inside it.
  const el = e.composedPath()[0];
  if (!(el instanceof HTMLElement)) return false;
  if (el instanceof HTMLInputElement) return !NO_TEXT.has(el.type);
  return el.isContentEditable || el.matches('textarea, select');
}

/** The usual listener: any press of the letter, wherever it was going. */
export const anyPress = (e: KeyboardEvent): Action | undefined => KEYS[e.key.toLowerCase()];

/** The detail: a press counts only when it is one plain press that nothing else is reading. */
export function safePress(e: KeyboardEvent): Action | undefined {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.repeat || e.isComposing) return;
  if (isTyping(e)) return;
  return KEYS[e.key.toLowerCase()];
}

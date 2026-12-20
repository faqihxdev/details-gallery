export type Mode = 'close' | 'guard';

/** How the visitor tried to leave the dialog. */
export type Via = 'escape' | 'outside' | 'cancel';

export type Outcome =
  | { kind: 'closed'; via: Via }
  | { kind: 'lost'; via: Via; chars: number }
  | { kind: 'asked'; via: Via; chars: number }
  | { kind: 'kept'; chars: number }
  | { kind: 'discarded'; chars: number }
  | { kind: 'posted' };

export interface Comment {
  id: number;
  from: string;
  text: string;
}

export const TASK = 'Swap the hero photo';

export const COMMENTS: Comment[] = [{ id: 1, from: 'Mei', text: 'The new one is in the shared folder, cropped to 16:9.' }];

export const characters = (n: number): string => (n === 1 ? '1 character' : `${n} characters`);

/** The way out, as the start of a sentence. `touch` says tap where a mouse would click. */
export function wayOut(via: Via, touch: boolean): string {
  if (via === 'escape') return 'Escape';
  if (via === 'cancel') return 'Cancel';
  return touch ? 'A tap outside' : 'A click outside';
}

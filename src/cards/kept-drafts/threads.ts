import { REPLY } from './demo';

export interface Thread {
  id: string;
  name: string;
  from: string;
  message: string;
}

export const THREADS: Thread[] = [
  { id: 'maya', name: 'Maya', from: 'Maya', message: 'Can you send me the slides before ten?' },
  { id: 'team', name: 'Team', from: 'Jonah', message: 'Which header do we keep, the light or the dark?' },
  { id: 'sam', name: 'Sam', from: 'Sam', message: 'Lunch on Friday still on?' },
];

export type Mode = 'forget' | 'keep';

export type Outcome =
  | { kind: 'lost'; via: 'switch' | 'reload'; chars: number; thread: string }
  | { kind: 'kept'; chars: number; thread: string }
  | { kind: 'restored'; via: 'switch' | 'reload'; chars: number; thread: string }
  | { kind: 'sent' };

/**
 * What outlives a remount, as a server and the address bar would: which thread is open,
 * what has been sent and the counts. Drafts are not here. The Without card keeps its draft
 * only in the field; the With card keeps it in localStorage.
 */
interface Memory {
  thread: string;
  sent: Record<string, string[]>;
  interruptions: number;
  lost: number;
  /** Characters in the field when the card was last taken down. */
  unsent: number;
  outcome: Outcome | null;
}

const fresh = (): Memory => ({ thread: THREADS[0].id, sent: {}, interruptions: 0, lost: 0, unsent: 0, outcome: null });

export const threadOf = (id: string): Thread => THREADS.find((thread) => thread.id === id) ?? THREADS[0];

export const MEMORY: Record<Mode, Memory> = { forget: fresh(), keep: fresh() };

export function forgetAll(): void {
  MEMORY.forget = fresh();
  MEMORY.keep = fresh();
  aside.clear();
  for (const thread of THREADS) {
    drafts.drop(thread.id);
    stored.drop(left(thread.id));
  }
}

const KEY = 'dg-kept-drafts:';

/** Where the With card keeps its drafts. If storage is blocked they live only as long as the page. */
const fallback = new Map<string, string>();

const stored = {
  read(thread: string): string {
    try {
      return localStorage.getItem(KEY + thread) ?? '';
    } catch {
      return fallback.get(thread) ?? '';
    }
  },
  write(thread: string, text: string): void {
    try {
      localStorage.setItem(KEY + thread, text);
    } catch {
      fallback.set(thread, text);
    }
  },
  drop(thread: string): void {
    try {
      localStorage.removeItem(KEY + thread);
    } catch {
      fallback.delete(thread);
    }
  },
};

/** What the demo writes, kept apart so that it never replaces or deletes a draft the visitor saved. */
const aside = new Map<string, string>();

export const drafts = {
  read: (thread: string): string => aside.get(thread) ?? stored.read(thread),
  write(thread: string, text: string): void {
    if (aside.has(thread)) aside.set(thread, text);
    else if (text) stored.write(thread, text);
    else stored.drop(thread);
  },
  drop: (thread: string): void => drafts.write(thread, ''),
};

export const clearAside = (): void => aside.clear();

/** Where the text that the last demo left in a thread is noted. A draft that still says it is not the visitor's,
    and nor is the demo's whole reply, which its first version saved without a note. */
const left = (thread: string): string => `demo:${thread}`;
const isOwn = (thread: string): boolean => !['', REPLY, stored.read(left(thread))].includes(stored.read(thread));

/** Whether the visitor left a draft here, which a demo that starts by itself would hide from them. */
export const hasOwnDraft = (): boolean => THREADS.some((thread) => isOwn(thread.id));

export function beginDemo(): void {
  MEMORY.forget = fresh();
  MEMORY.keep = fresh();
  for (const thread of THREADS) aside.set(thread.id, '');
}

/** Where the visitor has a draft of their own, the card goes on apart from it, so typing after the demo cannot replace it. */
export function endDemo(kept: boolean): void {
  for (const [thread, text] of aside) {
    if (kept && isOwn(thread)) continue;
    aside.delete(thread);
    if (!kept) continue;
    drafts.write(thread, text);
    if (text) stored.write(left(thread), text);
    else stored.drop(left(thread));
  }
}

export const characters = (n: number): string => (n === 1 ? '1 character' : `${n} characters`);

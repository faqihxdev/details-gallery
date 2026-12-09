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

/** What the tray types into both composers for anyone who would rather watch. */
export const SAMPLE = 'Running late, start without me';

export const TYPE_MS = 55;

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
  for (const thread of THREADS) drafts.drop(thread.id);
}

const KEY = 'dg-kept-drafts:';

/** Where the With card keeps its drafts. If storage is blocked they live only as long as the page. */
const fallback = new Map<string, string>();

export const drafts = {
  read(thread: string): string {
    try {
      return localStorage.getItem(KEY + thread) ?? '';
    } catch {
      return fallback.get(thread) ?? '';
    }
  },
  write(thread: string, text: string): void {
    if (!text) return drafts.drop(thread);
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

export const characters = (n: number): string => (n === 1 ? '1 character' : `${n} characters`);

export type PartId = 'meeting' | 'weather' | 'messages' | 'week';

interface Part {
  id: PartId;
  name: string;
  /** How long its request takes, in ms. The slow one takes what the tray says. */
  ms?: number;
}

export const PARTS: readonly Part[] = [
  { id: 'meeting', name: 'Next meeting', ms: 300 },
  { id: 'weather', name: 'Weather', ms: 800 },
  { id: 'messages', name: 'Messages', ms: 1400 },
  { id: 'week', name: 'This week' },
];

/** The range of the slow part's request, in ms. At its least it is still the slowest of the four. */
export const SLOW = { min: 1500, max: 6000, step: 500, initial: 3000 } as const;

/** Hours in meetings, Monday to Friday. */
export const WEEK = [2, 4, 1, 5, 2] as const;

export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)}\u00a0s`;

/** A request that takes `ms`. It rejects when it fails, and when the signal stops it. */
export function request(ms: number, fails: boolean, signal: AbortSignal): Promise<void> {
  return new Promise((done, fail) => {
    const stop = () => {
      clearTimeout(timer);
      fail(new Error('Stopped'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      if (fails) fail(new Error('No answer'));
      else done();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

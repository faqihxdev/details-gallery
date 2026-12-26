export type Mode = 'colour' | 'shape';

export const SERVICES = ['Sign-in', 'Payments', 'Search', 'Uploads', 'Email'] as const;
export type Service = (typeof SERVICES)[number];

/** Each window starts with its own outages, so solving one does not give the other away. */
export const FIRST_DOWN: Record<Mode, readonly Service[]> = {
  colour: ['Payments', 'Email'],
  shape: ['Sign-in', 'Uploads'],
};

/** Two services, never the pair a window had last time. */
export function freshOutage(last: readonly Service[]): Service[] {
  const lastKey = [...last].sort().join();
  for (;;) {
    const pool = [...SERVICES];
    const picked: Service[] = [];
    while (picked.length < 2) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    const ordered = SERVICES.filter((s) => picked.includes(s));
    if ([...ordered].sort().join() !== lastKey) return ordered;
  }
}

/** “Payments”, “Payments and Email”, “Sign-in, Payments and Email”. */
function listOf(names: readonly string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export interface Outcome {
  text: string;
  tone?: 'hit' | 'miss';
}

/** What a restart did, in the past tense, and what it left behind. */
export function restartOutcome(picked: readonly Service[], down: readonly Service[]): Outcome {
  if (picked.length === 0 && down.length === 0) return { text: 'Restarted nothing. Every service is already up.' };
  if (picked.length === 0) return { text: 'Restarted nothing. Tick the services that are down first.' };
  const needless = picked.filter((s) => !down.includes(s));
  const missed = down.filter((s) => !picked.includes(s));
  const said = `Restarted ${listOf(picked)}`;
  if (needless.length === 0 && missed.length === 0) {
    return {
      text: picked.length === 1 ? `${said}, the one that was down.` : `${said}, the ${picked.length === 2 ? 'two' : picked.length} that were down.`,
      tone: 'hit',
    };
  }
  if (needless.length === picked.length) {
    const who =
      picked.length === 1
        ? `${picked[0]}, which was up`
        : `${picked.length === 2 ? 'two' : picked.length} that were up`;
    const left = missed.length ? ` ${listOf(missed)} ${missed.length === 1 ? 'is' : 'are'} still down.` : '';
    return { text: `Restarted ${who}.${left}`, tone: 'miss' };
  }
  const problems: string[] = [];
  if (needless.length) problems.push(`${listOf(needless)} ${needless.length === 1 ? 'was' : 'were'} up`);
  if (missed.length) problems.push(`${listOf(missed)} ${missed.length === 1 ? 'is' : 'are'} still down`);
  return { text: `${said}. ${problems.join(', and ')}.`, tone: 'miss' };
}

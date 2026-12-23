export interface Command {
  name: string;
  icon: string;
}

/** In the order the menu shows them before anything is typed: the ones used last come first. */
const COMMANDS: readonly Command[] = [
  { name: 'Share page', icon: 'M8 9.5v-7M5.2 5 8 2.3 10.8 5M4.5 7.5H3.5v6h9v-6h-1' },
  { name: 'Add comment', icon: 'M3 3.5h10v7.5H8L5 13.5V11H3Z' },
  { name: 'Archive page', icon: 'M2.5 3.5h11v3h-11ZM3.5 6.5v6.5h9V6.5M6.5 9h3' },
  { name: 'Rename page', icon: 'M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3Z' },
  { name: 'Run spell check', icon: 'M2.5 11 5 4l2.5 7M3.4 8.6h3.2M8.5 10.5l2 2 3.5-4.5' },
  { name: 'Duplicate page', icon: 'M6 6h7v7H6ZM3.5 10H3V3h7v.5' },
  { name: 'Move to folder', icon: 'M2.5 12.5v-9h4L8 5.5h5.5v7Z' },
  { name: 'Request review', icon: 'M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4ZM6.5 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0' },
  { name: 'Restore old version', icon: 'M3 8a5 5 0 1 0 1.6-3.7M3 2.6v2.8h2.8M8 5.5V8l1.8 1.2' },
  { name: 'Remove cover', icon: 'M2.5 3.5h11v9h-11ZM5.8 6l4.4 4M10.2 6 5.8 10' },
  { name: 'Export as PDF', icon: 'M8 2.5v7M5.2 7 8 9.8 10.8 7M3 12.5h10' },
  { name: 'Delete page', icon: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5' },
];

/** The commands that match, best first: one that starts with the text, then a later word that does, then any other. */
export function matching(query: string): Command[] {
  const text = query.trim().toLowerCase();
  if (!text) return [...COMMANDS];
  const score = ({ name }: Command) => {
    const at = name.toLowerCase().indexOf(text);
    if (at <= 0) return at === 0 ? 0 : 3;
    return name.toLowerCase().includes(` ${text}`) ? 1 : 2;
  };
  return COMMANDS.filter((command) => score(command) < 3).sort((a, b) => score(a) - score(b));
}

/** A pointer this close to where it lay has been nudged, by a hand leaving it, and not moved. */
export const SLOP_PX = 4;

/** What the tray types into both menus. */
export const SAMPLE = 're';

/** Pauses in the tray's run, in ms, slow enough to read the highlight at each step. */
export const PACE = { rest: 450, read: 1300, key: 420, press: 240, leave: 900 } as const;

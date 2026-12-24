import sampleUrl from './sample.png?url';

export type Mode = 'ignore' | 'attach';

/** A picture on the message: one pasted for real, or a drawn one from the file list. */
export interface Picture {
  id: number;
  name: string;
  size: number;
  /** An object URL, released when the picture goes. A drawn file has none. */
  url?: string;
}

/** A file in the drawn list Attach opens. Only the saved screenshot holds a real picture. */
export interface Listed {
  name: string;
  size: number;
  file?: File;
}

export interface Outcome {
  text: string;
  tone?: 'hit' | 'miss';
}

export const DRAFT = 'The total at checkout is wrong. This is what I see:';

export const MAX_PICTURES = 3;
const MAX_BYTES = 10 * 1024 * 1024;

/** SVG is left out on purpose: it is a document that can carry scripts and links, not a plain picture. */
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp'];

export const RULES = 'PNG, JPEG or WebP, up to 10 MB. Stays on this page.';

const FOLDER: readonly Listed[] = [
  { name: 'Garden.jpg', size: 2_411_000 },
  { name: 'Receipt.jpg', size: 1_180_000 },
  { name: 'Screenshot 118.png', size: 412_000 },
  { name: 'Screenshot 121.png', size: 96_000 },
  { name: 'Team lunch.jpg', size: 3_020_000 },
];

/** A real PNG file, named as a browser names a pasted screenshot, so it goes the way a real one does. */
export async function drawnScreenshot(): Promise<File> {
  const answer = await fetch(sampleUrl);
  if (!answer.ok) throw new Error('The drawn screenshot did not load');
  return new File([await answer.blob()], 'image.png', { type: 'image/png' });
}

/** The name a file is saved under: its own, or numbered when the folder has one like it. */
export function freeName(name: string): string {
  const taken = (other: string) => FOLDER.some((item) => item.name === other);
  if (!taken(name)) return name;
  const dot = name.lastIndexOf('.');
  let n = 2;
  while (taken(`${name.slice(0, dot)} (${n})${name.slice(dot)}`)) n += 1;
  return `${name.slice(0, dot)} (${n})${name.slice(dot)}`;
}

const byName = new Intl.Collator('en', { numeric: true });

export function folderWith(saved: Listed | null): Listed[] {
  return [...FOLDER, ...(saved ? [saved] : [])].sort((a, b) => byName.compare(a.name, b.name));
}

export const isPicture = (file: File): boolean => file.type.startsWith('image/');

export const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** A long name keeps its start and its extension. */
export function shortName(name: string): string {
  if (name.length <= 24) return name;
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 && name.length - dot <= 6 ? name.slice(dot) : '';
  return `${name.slice(0, 22 - ext.length)}…${ext}`;
}

/** Why a file cannot be attached, or null when it can. */
export function refusal(file: File): string | null {
  const name = shortName(file.name);
  if (file.type === 'image/svg+xml') return `${name} is an SVG, which can carry code. Use PNG, JPEG or WebP.`;
  if (!isPicture(file)) return `${name} is not a picture. Use PNG, JPEG or WebP.`;
  if (!ALLOWED.includes(file.type)) return `${name} is a kind this box does not take. Use PNG, JPEG or WebP.`;
  if (file.size > MAX_BYTES) return `${name} is over the 10 MB limit.`;
  return null;
}

/**
 * Text wins over a picture that comes with it, since the picture is only a copy of the text.
 * A file copied in a file manager can bring its own name as text, which is not what was copied.
 */
export function holdsText(text: string, files: readonly File[]): boolean {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.length > 0 && !lines.every((line) => files.some((file) => file.name === line));
}

/** The steps in order, a repeated one named once with its count. */
export function stepWords(steps: readonly string[]): string {
  return [...new Set(steps)]
    .map((what) => {
      const times = steps.filter((other) => other === what).length;
      return times === 1 ? what : times === 2 ? `${what} twice` : `${what} ${times} times`;
    })
    .join(', ');
}

/** What the clipboard held, in the words the meter shows. */
export function heldWords(text: boolean, files: readonly File[]): string {
  const pictures = files.filter(isPicture).length;
  const others = files.length - pictures;
  const parts = [
    text && 'text',
    pictures > 0 && plural(pictures, 'picture'),
    others > 0 && plural(others, 'other file'),
  ].filter(Boolean);
  return parts.join(' + ') || 'nothing to use';
}

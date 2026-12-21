export type Mode = 'open' | 'catch';

/** A file being attached: one dropped or picked for real, or the drawn one the tray drags in. */
export interface Receipt {
  name: string;
  size: number;
  type: string;
  /** An object URL for a real image, so it can be shown. */
  url?: string;
}

export type Side = 'above' | 'below' | 'left of' | 'right of';

/** How far outside the drop zone a file landed, and on which side. */
export interface Miss {
  px: number;
  side: Side;
}

export type Outcome =
  | { kind: 'attached'; name: string; via: 'drop' | 'picker' }
  | { kind: 'caught'; name: string; miss: Miss }
  | { kind: 'opened'; name: string; miss: Miss }
  | { kind: 'downloaded'; name: string; miss: Miss }
  | { kind: 'emptied'; fields: number }
  | { kind: 'removed'; name: string }
  | { kind: 'sent'; name: string }
  | { kind: 'unsent' };

export interface Draft {
  merchant: string;
  amount: string;
}

/** What the visitor has already typed when the card opens: the work a stray drop throws away. */
export const DRAFT: Draft = { merchant: 'Harbour Café', amount: '42.50' };

/** The file the tray drags in, for people with no receipt to hand. */
export const DRAWN: Receipt = { name: 'receipt.pdf', size: 86_400, type: 'application/pdf' };

/** How far below the zone's bottom edge the tray's file lands. */
export const NEAR_MISS_PX = 18;

export const filledFields = (d: Draft): number => [d.merchant, d.amount].filter((v) => v.trim()).length;

export const fieldsWord = (n: number): string => (n === 1 ? '1 typed field' : `${n} typed fields`);

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Files a browser shows in the tab when dropped on a page; others it downloads. */
export const opensInTab = (type: string): boolean =>
  /^(image|video|audio|text)\//.test(type) || type === 'application/pdf';

/** True for a drag that carries files, not text or a link dragged within the page. */
export const carriesFiles = (e: DragEvent): boolean => Boolean(e.dataTransfer?.types.includes('Files'));

/** Distance from a point to a box, zero inside it. */
export function missOf(x: number, y: number, box: DOMRect): Miss | null {
  const dx = x < box.left ? box.left - x : x > box.right ? x - box.right : 0;
  const dy = y < box.top ? box.top - y : y > box.bottom ? y - box.bottom : 0;
  if (dx === 0 && dy === 0) return null;
  const side: Side =
    dy >= dx ? (y < box.top ? 'above' : 'below') : x < box.left ? 'left of' : 'right of';
  return { px: Math.max(1, Math.round(Math.hypot(dx, dy))), side };
}

export const missWords = (m: Miss): string => `${m.px} px ${m.side} the box`;

/** A long file name keeps its start and its extension, so the hint stays within two lines. */
export function shortName(name: string): string {
  if (name.length <= 24) return name;
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 && name.length - dot <= 6 ? name.slice(dot) : '';
  return `${name.slice(0, 22 - ext.length)}…${ext}`;
}

export function outcomeText(o: Outcome): { text: string; tone?: 'hit' | 'miss' } {
  if ('name' in o) o = { ...o, name: shortName(o.name) };
  switch (o.kind) {
    case 'attached':
      return { text: `Attached ${o.name}${o.via === 'picker' ? ' from the file picker' : ''}.` };
    case 'caught':
      return {
        text: `Caught ${o.name} ${missWords(o.miss)} and attached it. The fields kept what you typed.`,
        tone: 'hit',
      };
    case 'opened':
      return { text: `Dropped ${missWords(o.miss)}. The browser opened ${o.name} in place of the form.`, tone: 'miss' };
    case 'downloaded':
      return {
        text: `Dropped ${missWords(o.miss)}. The browser downloaded ${o.name} instead of attaching it.`,
        tone: 'miss',
      };
    case 'emptied':
      return {
        text:
          o.fields > 0
            ? `Went back. The form loaded again empty, so ${fieldsWord(o.fields)} ${o.fields === 1 ? 'is' : 'are'} gone.`
            : 'Went back. The form loaded again empty.',
        tone: 'miss',
      };
    case 'removed':
      return { text: `Removed ${o.name}.` };
    case 'sent':
      return { text: `Sent the report with ${o.name}.`, tone: 'hit' };
    case 'unsent':
      return { text: 'Not sent: the report has no receipt yet.', tone: 'miss' };
  }
}

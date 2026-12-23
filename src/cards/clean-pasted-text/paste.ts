export type Mode = 'styled' | 'clean';

/** The only style Without keeps. None of these can load a file or run anything. */
const LOOK = ['font-family', 'font-size', 'color', 'background-color'] as const;
type Look = Partial<Record<(typeof LOOK)[number], string>>;

interface Link {
  href: string;
  look: Look;
}

/** A stretch of text written one way. A line break is a run of its own. */
interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
  look: Look;
  link?: Link;
}

export interface Block {
  kind: 'p' | 'ul' | 'ol';
  runs: Run[];
}

interface Context extends Omit<Run, 'text'> {
  kind: Block['kind'];
  /** Spaces and line breaks in the source count, as in <pre>. */
  pre: boolean;
}

const LINKS = new Set(['http:', 'https:', 'mailto:']);

const tags = (names: string) => new Set(names.split(' '));

/** What these hold is not text to read, so it goes with them. Any other tag goes and leaves its text. */
const SKIPPED = tags(
  'audio base button canvas embed head iframe img input link math meta noscript object picture script select style svg template textarea title video',
);

const BLOCKS = tags(
  'address article aside blockquote body dd div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section table tr ul',
);

function safeLink(href: string | null): string | undefined {
  try {
    const url = new URL(href ?? '');
    return LINKS.has(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Values that leave an element looking like the one around it. */
const AS_AROUND = /^(inherit|unset|revert|revert-layer)$/;

function lookOf(style: CSSStyleDeclaration, inherited: Look): Look {
  const own: Look = {};
  for (const name of LOOK) {
    const value = style.getPropertyValue(name);
    if (!value || AS_AROUND.test(value) || /\b(url|var|attr|env)\(/i.test(value)) continue;
    // A clear background lets the one behind it show.
    if (name === 'background-color' && /^(initial|transparent|rgba\(0, 0, 0, 0\))$/.test(value)) continue;
    own[name] = value;
  }
  return Object.keys(own).length ? { ...inherited, ...own } : inherited;
}

function contextOf(el: HTMLElement, from: Context): Context {
  const tag = el.localName;
  const { fontWeight, fontStyle, whiteSpace } = el.style;
  const context = { ...from, look: lookOf(el.style, from.look) };
  if (/^(b|strong|th|h[1-6])$/.test(tag)) context.bold = true;
  if (/^(i|em)$/.test(tag)) context.italic = true;
  // Google Docs wraps a whole copy in a <b> that says font-weight: normal.
  if (fontWeight && !AS_AROUND.test(fontWeight)) context.bold = fontWeight.startsWith('bold') || Number(fontWeight) >= 600;
  if (fontStyle && !AS_AROUND.test(fontStyle)) context.italic = /^(italic|oblique)/.test(fontStyle);
  if (tag === 'pre') context.pre = true;
  else if (whiteSpace && !AS_AROUND.test(whiteSpace)) context.pre = whiteSpace.startsWith('pre');
  if (tag === 'ul' || tag === 'ol') context.kind = tag;
  if (tag === 'a') {
    const href = safeLink(el.getAttribute('href'));
    context.link = href ? { href, look: context.look } : undefined;
  }
  return context;
}

/** Pasted HTML as plain data: paragraphs and list items, each a row of runs. None of its own markup is carried on. */
export function readHtml(html: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | undefined;

  function close() {
    if (!open) return;
    const { kind, runs } = open;
    open = undefined;
    while (runs.at(-1)?.text === '\n') runs.pop();
    const last = runs.at(-1);
    if (last) last.text = last.text.replace(/ +$/, '');
    if (runs.some((run) => run.text.trim())) blocks.push({ kind, runs: runs.filter((run) => run.text) });
  }

  function add(raw: string, { kind, pre, bold, italic, look, link }: Context) {
    const last = open?.runs.at(-1);
    const text = raw !== '\n' && !pre && (!last || /[ \n]$/.test(last.text)) ? raw.replace(/^ /, '') : raw;
    if (!text) return;
    const same = last && last.bold === bold && last.italic === italic && last.look === look && last.link === link;
    if (same && text !== '\n' && last.text !== '\n') {
      last.text += text;
      return;
    }
    open ??= { kind, runs: [] };
    open.runs.push({ text, bold, italic, look, link });
  }

  function addText(text: string, context: Context) {
    if (!context.pre) add(text.replace(/[ \t\r\n\f]+/g, ' '), context);
    else for (const part of text.split(/(\r?\n)/)) if (part) add(part.endsWith('\n') ? '\n' : part, context);
  }

  function walk(parent: Node, context: Context) {
    for (const node of parent.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) addText(node.nodeValue ?? '', context);
      if (!(node instanceof HTMLElement) || SKIPPED.has(node.localName)) continue;
      if (node.hidden || node.style.display === 'none') continue;
      const tag = node.localName;
      if (tag === 'br') {
        if (open) add('\n', context);
        continue;
      }
      if (BLOCKS.has(tag)) close();
      walk(node, contextOf(node, context));
      if (BLOCKS.has(tag)) close();
      else if (tag === 'td' || tag === 'th') add(' ', context);
    }
  }

  // A parsed document is inert: it runs no script and loads no image, font or style sheet.
  const page = new DOMParser().parseFromString(html, 'text/html');
  // A field named childNodes or style takes the place of its form's own property, and an image
  // named body of the document's, so names go first.
  for (const el of Document.prototype.querySelectorAll.call(page, '[name], [id]')) {
    for (const name of ['name', 'id']) Element.prototype.removeAttribute.call(el, name);
  }
  walk(page.body, { kind: 'p', pre: false, bold: false, italic: false, look: {} });
  close();
  return blocks;
}

/** Each line is a paragraph. A blank one between two others is kept, with no runs. */
export const readText = (text: string): Block[] =>
  text
    .replace(/^[\r\n]+|[\r\n]+$/g, '')
    .split(/\r?\n/)
    .map((line) => ({ kind: 'p' as const, runs: line ? [{ text: line, bold: false, italic: false, look: {} }] : [] }))
    .filter((block, _, all) => block.runs.length || all.length > 1);

function wear<T extends HTMLElement>(el: T, look: Look): T {
  for (const name of LOOK) if (look[name]) el.style.setProperty(name, look[name]);
  return el;
}

function wrap(node: Node, tag: 'em' | 'strong' | 'span'): HTMLElement {
  const el = document.createElement(tag);
  el.append(node);
  return el;
}

function buildRun(run: Run, around: Look | undefined): Node {
  if (run.text === '\n') return document.createElement('br');
  let node: Text | HTMLElement = document.createTextNode(run.text);
  if (run.italic) node = wrap(node, 'em');
  if (run.bold) node = wrap(node, 'strong');
  if (run.look === around || !Object.keys(run.look).length) return node;
  return wear(node instanceof HTMLElement ? node : wrap(node, 'span'), run.look);
}

/** Runs that differed only in their look are one run without it. */
function withoutLook(runs: Run[]): Run[] {
  const joined: Run[] = [];
  for (const run of runs) {
    const last = joined.at(-1);
    const same = last && last.bold === run.bold && last.italic === run.italic && last.link === run.link;
    if (same && last.text !== '\n' && run.text !== '\n') last.text += run.text;
    else joined.push({ ...run, look: {} });
  }
  return joined;
}

/** One paragraph or list item, made new from a short list of tags. */
export function buildBlock(tag: 'p' | 'li', block: Block, mode: Mode): HTMLElement {
  const runs = mode === 'clean' ? withoutLook(block.runs) : block.runs;
  const el = document.createElement(tag);
  if (!runs.length) el.append(document.createElement('br'));
  let link: Link | undefined;
  let into: HTMLElement = el;
  for (const run of runs) {
    if (run.link !== link) {
      link = run.link;
      into = el;
      if (link) {
        const a = document.createElement('a');
        a.href = link.href;
        el.append(mode === 'styled' ? wear(a, link.look) : a);
        into = a;
      }
    }
    into.append(buildRun(run, link?.look));
  }
  return el;
}

export function build(blocks: Block[], mode: Mode): HTMLElement[] {
  const built: HTMLElement[] = [];
  for (const block of blocks) {
    if (block.kind === 'p') {
      built.push(buildBlock('p', block, mode));
      continue;
    }
    if (built.at(-1)?.localName !== block.kind) built.push(document.createElement(block.kind));
    built.at(-1)?.append(buildBlock('li', block, mode));
  }
  return built;
}

export interface Reading {
  fonts: number;
  sizes: number;
  colours: number;
  highlights: number;
  bold: number;
  italics: number;
  links: number;
  lists: number;
}

const CLEAR = 'rgba(0, 0, 0, 0)';

/** Reads the text as it is drawn: every font, size, colour and highlight that is not the field's own. */
export function measure(field: HTMLElement): Reading {
  const own = getComputedStyle(field);
  // The caret has the colour of the message's own links.
  const ownLink = own.caretColor;
  const fonts = new Set<string>();
  const sizes = new Set<string>();
  const colours = new Set<string>();
  const highlights = new Set<string>();
  const texts = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const parent = texts.currentNode.parentElement;
    if (!parent || !texts.currentNode.nodeValue?.trim()) continue;
    const { fontFamily, fontSize, color } = getComputedStyle(parent);
    if (fontFamily !== own.fontFamily) fonts.add(fontFamily);
    if (fontSize !== own.fontSize) sizes.add(fontSize);
    if (color !== (parent.closest('a') ? ownLink : own.color)) colours.add(color);
    for (let el: HTMLElement | null = parent; el && el !== field; el = el.parentElement) {
      const { backgroundColor } = getComputedStyle(el);
      if (backgroundColor === CLEAR) continue;
      highlights.add(backgroundColor);
      break;
    }
  }
  const count = (selector: string) => field.querySelectorAll(selector).length;
  // A phrase in two colours is two tags side by side.
  const phrases = (selector: string) =>
    [...field.querySelectorAll(selector)].filter((el) => !(el.previousSibling instanceof Element && el.previousSibling.matches(selector))).length;
  return {
    fonts: fonts.size,
    sizes: sizes.size,
    colours: colours.size,
    highlights: highlights.size,
    bold: phrases('b, strong'),
    italics: phrases('i, em'),
    links: count('a'),
    lists: count('ul, ol'),
  };
}

/** What a paste holds, measured in a hidden copy of the field. */
export function measurePaste(field: HTMLElement, blocks: Block[]): Reading {
  const copy = document.createElement('div');
  copy.className = field.className;
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText = 'position: absolute; visibility: hidden;';
  copy.append(...build(blocks, 'styled'));
  field.after(copy);
  const reading = measure(copy);
  copy.remove();
  return reading;
}

const list = new Intl.ListFormat('en-GB');
const naming = (parts: [count: number, name: string][]) =>
  list.format(parts.filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}${n === 1 ? '' : 's'}`));

export const styleCount = (r: Reading) => r.fonts + r.sizes + r.colours + r.highlights;

export const nameStyles = (r: Reading) =>
  naming([[r.fonts, 'font'], [r.sizes, 'size'], [r.colours, 'colour'], [r.highlights, 'highlight']]);

export const nameMeaning = (r: Reading) => naming([[r.bold, 'bold phrase'], [r.italics, 'italic phrase'], [r.links, 'link'], [r.lists, 'list']]);

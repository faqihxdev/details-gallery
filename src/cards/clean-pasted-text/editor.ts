import { build, buildBlock, type Block, type Mode } from './paste';

/** A place in the message, as a range has it. */
export type Spot = [node: Node, offset: number];

const TYPING_PAUSE_MS = 1000;
const MOST_STEPS = 100;

const isList = (node: Node): boolean => node.nodeName === 'UL' || node.nodeName === 'OL';

function emptyLine(): HTMLElement {
  const p = document.createElement('p');
  p.append(document.createElement('br'));
  return p;
}

/**
 * Puts loose text and a browser's own <div> lines in paragraphs. They come from typing in an
 * emptied field and from leaving a list. Gives back which paragraph took the place of each <div>.
 */
function tidy(field: HTMLElement): Map<Node, Node> {
  const swapped = new Map<Node, Node>();
  let loose: HTMLElement | undefined;
  const nodes = Array.from(field.childNodes);
  for (const node of nodes) {
    if (node.nodeName === 'P' || isList(node)) {
      loose = undefined;
    } else if (node.nodeName === 'DIV') {
      const p = document.createElement('p');
      p.append(...node.childNodes);
      node.replaceWith(p);
      swapped.set(node, p);
      loose = undefined;
    } else {
      if (!loose) {
        loose = document.createElement('p');
        node.before(loose);
      }
      loose.append(node);
    }
  }
  if (!field.firstChild) field.append(emptyLine());
  return swapped;
}

/** The same place, inside a paragraph or a list item. */
function settle(field: HTMLElement, [node, offset]: Spot): Spot {
  while (node === field || isList(node)) {
    const child: Node | undefined = node.childNodes[offset];
    if (child) [node, offset] = [child, 0];
    else if (node.lastChild) [node, offset] = [node.lastChild, node.lastChild.childNodes.length];
    else break;
  }
  return [node, offset];
}

function blockOf(node: Node): HTMLElement {
  const block = (node instanceof HTMLElement ? node : node.parentElement)?.closest<HTMLElement>('p, li');
  if (!block) throw new Error('The caret is not in a paragraph.');
  return block;
}

/** Splitting a paragraph leaves empty tags behind, and an empty paragraph has a <br> to hold it open. */
function prune(part: HTMLElement | DocumentFragment) {
  if (!part.textContent) part.replaceChildren();
  for (const el of part.querySelectorAll('a, b, strong, i, em, span')) if (!el.textContent) el.remove();
}

function endOf(block: Node): Spot {
  let node = block;
  while (node.lastChild) node = node.lastChild;
  return node.nodeType === Node.TEXT_NODE ? [node, node.nodeValue?.length ?? 0] : [block, block.childNodes.length];
}

/** An empty line at the foot of the message. */
export function footOf(field: HTMLElement): Spot {
  tidy(field);
  const last = field.lastElementChild;
  if (last?.nodeName === 'P' && !last.textContent) return [last, 0];
  const line = emptyLine();
  field.append(line);
  return [line, 0];
}

/** Puts a paste in place of what lies between two spots, and gives back where the caret goes. */
export function insert(field: HTMLElement, from: Spot, to: Spot, blocks: Block[], mode: Mode, plain: boolean): Spot {
  const swapped = tidy(field);
  const [start, end] = [from, to].map(([node, offset]) => settle(field, [swapped.get(node) ?? node, offset]));
  const range = document.createRange();
  range.setStart(...start);
  range.setEnd(...end);
  const first = blockOf(start[0]);
  const last = blockOf(end[0]);
  range.deleteContents();
  if (last !== first) {
    const list = last.parentElement;
    first.append(...last.childNodes);
    last.remove();
    if (list && isList(list) && !list.firstElementChild) list.remove();
  }
  range.setStart(...start);

  // Plain text takes the style around the caret, as typing does.
  if (plain && blocks.length === 1) {
    range.collapse(true);
    const text = document.createTextNode(blocks[0].runs[0].text);
    range.insertNode(text);
    if (first.lastChild?.nodeName === 'BR') first.lastChild.remove();
    return [text, text.length];
  }

  range.setEnd(first, first.childNodes.length);
  const tail = range.extractContents();
  prune(tail);
  prune(first);

  const parts = first.nodeName === 'LI' ? blocks.filter((block) => block.runs.length).map((block) => buildBlock('li', block, mode)) : build(blocks, mode);
  if (!isList(parts[0])) first.append(...(parts.shift()?.childNodes ?? []));
  first.after(...parts);
  const foot = parts.at(-1) ?? first;
  if (!first.firstChild) first.remove();
  const caret = endOf(isList(foot) ? (foot.lastElementChild ?? foot) : foot);
  if (tail.firstChild) {
    if (isList(foot)) {
      const rest = document.createElement('p');
      rest.append(tail);
      foot.after(rest);
    } else foot.append(tail);
  }
  return caret;
}

/** Where the selection starts and ends, when it is in the field. */
export function selectionIn(field: HTMLElement): [Spot, Spot] | null {
  const selection = getSelection();
  if (!selection?.rangeCount) return null;
  const { startContainer, startOffset, endContainer, endOffset } = selection.getRangeAt(0);
  if (!field.contains(startContainer) || !field.contains(endContainer)) return null;
  return [
    [startContainer, startOffset],
    [endContainer, endOffset],
  ];
}

type Path = number[];

interface Step {
  nodes: Node[];
  selection: [Path, Path] | null;
}

function pathOf(field: Node, [node, offset]: Spot): Path {
  const path = [offset];
  for (let at = node; at !== field && at.parentNode; at = at.parentNode) {
    path.unshift([...at.parentNode.childNodes].indexOf(at as ChildNode));
  }
  return path;
}

function spotAt(field: Node, path: Path): Spot {
  let node = field;
  for (const index of path.slice(0, -1)) node = node.childNodes[index];
  return [node, path[path.length - 1]];
}

/**
 * Undo and redo for one field. The browser's own undo does not know of text put in by a script,
 * and is shared by every field on the page.
 */
export class History {
  private past: Step[] = [];
  private future: Step[] = [];
  private typedAt = -Infinity;
  private readonly field: HTMLElement;

  constructor(field: HTMLElement) {
    this.field = field;
  }

  private take(): Step {
    const selected = selectionIn(this.field);
    return {
      nodes: [...this.field.childNodes].map((node) => node.cloneNode(true)),
      selection: selected && [pathOf(this.field, selected[0]), pathOf(this.field, selected[1])],
    };
  }

  /** Call before a change. Typing without a pause is one step. */
  remember(typing = false) {
    const now = performance.now();
    const going = typing && now - this.typedAt < TYPING_PAUSE_MS;
    this.typedAt = typing ? now : -Infinity;
    if (going) return;
    this.past = [...this.past, this.take()].slice(-MOST_STEPS);
    this.future = [];
  }

  /** Goes a step back or forward, and says whether there was one. */
  go(way: 'back' | 'forward'): boolean {
    const [from, to] = way === 'back' ? [this.past, this.future] : [this.future, this.past];
    const step = from.pop();
    if (!step) return false;
    to.push(this.take());
    this.typedAt = -Infinity;
    this.field.replaceChildren(...step.nodes);
    if (step.selection && document.activeElement === this.field) {
      const [start, end] = step.selection.map((path) => spotAt(this.field, path));
      getSelection()?.setBaseAndExtent(...start, ...end);
    }
    return true;
  }

  clear() {
    this.past = [];
    this.future = [];
    this.typedAt = -Infinity;
  }
}

/**
 * The hand that plays a card's demo: a drawn pointer that moves, presses, types and scrolls in one
 * side of the pair, through the same events a visitor's own hand sends.
 */

import { STATES } from './hand-states';

export type Side = 'without' | 'with';

/** A demo, played on the Without card and then, the same way, on the With card. */
export type Play = (hand: Hand) => Promise<void>;

/** What the hand is: a mouse, a finger, whichever the visitor's own screen is used with, or a finger the card draws itself. */
export type Pointer = 'mouse' | 'touch' | 'any' | 'drawn';

/** An element, or a selector inside the side being played. */
type Target = string | Element;

/** What the overlay draws. */
export interface Drawing {
  x: number;
  y: number;
  shown: boolean;
  down: boolean;
  touch: boolean;
  /** The key being pressed, such as "Tab". */
  key: string;
  /** The name of the file being carried. */
  file: string;
}

/** Thrown out of whatever the hand is doing when the visitor takes over. */
export class Stopped extends Error {}

const POINTER_ID = 7001;
/** Two frames at 60 a second, in ms. */
const TWO_FRAMES = 34;
/** How much later than planned a movement may end, in ms, so that a slow computer still gets through a demo. */
const MOST_DELAY = 300;
/** Whether the visitor asked for less motion. The module also loads on the server, which has no such thing. */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex], [contenteditable="true"]';
const TYPED = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea';

/** Fastest at its end, where a finger that flicks leaves the screen. */
const fling = (t: number) => t ** 3;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const isRange = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === 'range';
const chain = (el: Element | null): Element[] => (el ? [el, ...chain(el.parentElement)] : []);

/** What shows of the page around an element: on a phone the pair scrolls between the bar and the tray. */
function viewOf(el: Element): { top: number; bottom: number } {
  const pair = el.closest('.pm-pair');
  return pair && getComputedStyle(pair).overflowY !== 'visible' ? pair.getBoundingClientRect() : { top: 0, bottom: innerHeight };
}

/** The place in the text nearest to a point, or null where text cannot be selected. */
function textAt(x: number, y: number): CaretPosition | null {
  const place = document.caretPositionFromPoint?.(x, y) ?? null;
  if (!(place?.offsetNode instanceof Text)) return null;
  const el = place.offsetNode.parentElement;
  return el && getComputedStyle(el).getPropertyValue('-webkit-user-select') !== 'none' ? place : null;
}

/** As src/build/hand-styles.ts rewrites the stylesheets. */
const taught = (selector: string) =>
  selector.replace(
    /:(hover|active|focus-visible)(?![\w-])/g,
    (pseudo, name: keyof typeof STATES) => `:is(${pseudo}, [${STATES[name]}])`,
  );

export class Hand {
  side: Side = 'without';
  /** The window of the side being played. */
  root!: HTMLElement;
  readonly touch: boolean;

  #draw: Drawing;
  #signal: AbortSignal;
  #x = 0;
  #y = 0;
  #over: Element | null = null;
  #pressed: Element | null = null;
  #held: Element | null = null;
  /** Whether a key was the last thing used, which is when focus shows its ring. */
  #keyed = false;
  /** What a swipe under way started on. */
  #swiped: Element | null = null;
  /** The element that last heard it has the capture. */
  #told: Element | null = null;
  #landing = false;
  /** Where a mouse began to drag across text, which the browser selects only for a real one. */
  #anchor: CaretPosition | null = null;
  /** The file being carried, which the page hears of through drag events in place of pointer events. */
  #cargo: DataTransfer | null = null;
  /** The value of the slider being held when it was pressed. */
  #slidFrom = '';
  /** The fields that lost their keyboard, with the inputmode each one had. */
  #fields = new Map<HTMLElement, string | null>();
  /** What the page is being scrolled to. */
  #revealing: Element | null = null;
  /** How far everything around the card has scrolled, and how far the page has carried the card. */
  #scrolled = new Map<Element, { x: number; y: number }>();
  #slid = { x: 0, y: 0 };
  /** The visitor scrolled on, and what the hand was going for is out of sight. */
  leftBehind = false;
  #undo: (() => void)[] = [];
  /** When something last happened: the hand acted, or what it waited for came. */
  #acted = 0;

  constructor(draw: Drawing, pointer: Pointer, signal: AbortSignal) {
    const noHover = matchMedia('(hover: none)').matches;
    this.touch = pointer === 'touch' || pointer === 'drawn' || (pointer === 'any' && noHover);
    this.#draw = draw;
    this.#signal = signal;
    draw.touch = this.touch;
    if (!this.touch && noHover) {
      document.documentElement.dataset.handHover = '';
      this.#undo.push(() => delete document.documentElement.dataset.handHover);
    }
    this.#lendCapture();
    this.#lendStates();
    this.#lendFocus();
    this.#followFocus();
    this.#followScroll();
  }

  // ---------- For the player ----------

  /** Starts on a side, with the pointer coming from where it was, or from `from`. */
  async start(side: Side, root: HTMLElement, from?: { x: number; y: number }): Promise<void> {
    this.side = side;
    this.root = root;
    const card = root.closest<HTMLElement>('.pm-pair-card') ?? root;
    const box = card.getBoundingClientRect();
    const view = viewOf(card);
    if (box.top < view.top || box.bottom > view.bottom) {
      await this.#reveal(card, 'center');
      const now = card.getBoundingClientRect();
      from = { x: now.left + now.width / 2, y: Math.min(now.bottom, view.bottom) - 40 };
    }
    if (from) {
      this.#x = from.x;
      this.#y = from.y;
    }
    this.#scrolled = new Map(chain(card).map((el) => [el, { x: el.scrollLeft, y: el.scrollTop }]));
    this.#slid = { x: 0, y: 0 };
    this.#show();
    this.#draw.shown = true;
    // It is seen first, and then sets off. On the second side it is in view already.
    if (side === 'without') await this.wait(260);
  }

  /** Leaves `ms` to read how it went, counted from the last thing that happened. */
  async rest(ms: number): Promise<void> {
    await this.wait(Math.max(0, this.#acted + ms - performance.now()));
  }

  /** Lets go of everything. */
  end(): void {
    // A smooth scroll under way would go on and fight the visitor's own.
    for (const el of chain(this.#revealing)) el.scrollTo({ left: el.scrollLeft, top: el.scrollTop, behavior: 'instant' });
    if (this.#pressed) this.#send('pointercancel', this.#held ?? this.#pressed, { buttons: 0 });
    if (this.#swiped) this.#swipe('touchcancel', this.#swiped);
    this.#swiped = null;
    this.#setCapture(null);
    this.#mark('active', null);
    this.#pressed = null;
    this.#anchor = null;
    this.#leave();
    this.#cargo = null;
    for (const name of Object.values(STATES)) {
      for (const el of document.querySelectorAll(`[${name}]`)) el.removeAttribute(name);
    }
    for (const [field, mode] of this.#fields) {
      if (mode === null) field.removeAttribute('inputmode');
      else field.setAttribute('inputmode', mode);
    }
    for (const undo of this.#undo) undo();
    Object.assign(this.#draw, { shown: false, down: false, key: '', file: '' });
  }

  // ---------- For the demos ----------

  /** The first element that matches, and that has `text` in it when given. Throws when there is none. */
  find(target: Target, text = ''): HTMLElement {
    const found =
      typeof target === 'string'
        ? [...this.root.querySelectorAll(target)].find((el) => el.textContent.includes(text))
        : target;
    if (!(found instanceof HTMLElement)) throw new Error(`The ${this.side} card has no ${String(target)} ${text}`.trim());
    return found;
  }

  wait(ms: number): Promise<void> {
    return new Promise((done, fail) => {
      if (this.#signal.aborted) {
        fail(new Stopped());
        return;
      }
      const stop = () => {
        clearTimeout(timer);
        fail(new Stopped());
      };
      const timer = setTimeout(() => {
        this.#signal.removeEventListener('abort', stop);
        done();
      }, ms);
      this.#signal.addEventListener('abort', stop, { once: true });
    });
  }

  /** Waits for something the demo cannot time, such as a simulated load. Throws after `ms`. */
  async until(check: () => unknown, ms = 6000): Promise<void> {
    const from = performance.now();
    while (!check()) {
      if (performance.now() - from > ms) throw new Error(`The ${this.side} card never got to: ${check}`);
      await this.#frame();
    }
    this.#acted = performance.now();
  }

  /**
   * Moves in a straight line to where the target is when it sets off, as a person aims.
   * `at` is the spot inside it, from 0 to 1 each way. `by` moves on from there, in px.
   * A target that is off the screen, such as a setting over the cards on a phone, is scrolled to first.
   */
  async move(
    target?: Target,
    { at = [0.5, 0.5], by = [0, 0], ms, flick = false }: { at?: [number, number]; by?: [number, number]; ms?: number; flick?: boolean } = {},
  ): Promise<void> {
    const el = target && this.find(target);
    const aim = () => {
      const box = el ? el.getBoundingClientRect() : { left: this.#x, top: this.#y, width: 0, height: 0 };
      return { x: box.left + box.width * at[0] + by[0], y: box.top + box.height * at[1] + by[1] };
    };
    const from = { x: this.#x, y: this.#y };
    let to = aim();
    if (el && !this.#pressed) {
      const view = viewOf(el);
      if (to.y < view.top || to.y > view.bottom) {
        if (this.#slid.y) {
          this.leftBehind = true;
          throw new Error('The visitor scrolled the card away');
        }
        await this.#reveal(el, 'nearest');
        to = aim();
      }
    }
    this.#draw.shown = true;
    const time = ms ?? Math.min(900, 260 + Math.hypot(to.x - from.x, to.y - from.y) * 0.9);
    // A finger in the air touches nothing, so nothing hears of it until it lands.
    const heard = !this.touch || this.#pressed !== null || this.#cargo !== null;
    const pace = flick ? fling : ease;
    const carried = this.#carried();
    await this.#during(time, (t) => {
      this.#x = from.x + (to.x - from.x) * pace(t) + carried().x;
      this.#y = from.y + (to.y - from.y) * pace(t) + carried().y;
      // Without motion the pointer hops, unless it is holding something that has to move with it.
      if (!still() || this.#pressed || this.#cargo || t === 1) this.#show();
      if (heard) this.#travel();
    });
  }

  /** Follows a path through points in the window, in px, at an even pace, as a hand traces a line. */
  async trace(points: readonly { x: number; y: number }[], ms: number): Promise<void> {
    if (points.length < 2) return;
    const lengths = points.map(({ x, y }, i) => (i ? Math.hypot(x - points[i - 1].x, y - points[i - 1].y) : 0));
    const whole = lengths.reduce((sum, length) => sum + length, 0);
    const heard = !this.touch || this.#pressed !== null || this.#cargo !== null;
    this.#draw.shown = true;
    const carried = this.#carried();
    await this.#during(ms, (t) => {
      let left = whole * t;
      let to = 1;
      while (to < points.length - 1 && left > lengths[to]) left -= lengths[to++];
      const from = points[to - 1];
      const part = lengths[to] ? Math.min(1, left / lengths[to]) : 1;
      this.#x = from.x + (points[to].x - from.x) * part + carried().x;
      this.#y = from.y + (points[to].y - from.y) * part + carried().y;
      if (!still() || this.#pressed || this.#cargo || t === 1) this.#show();
      if (heard) this.#travel();
    });
  }

  /** Presses where the pointer is. */
  async press(): Promise<void> {
    const target = document.elementFromPoint(this.#x, this.#y);
    if (!target) return;
    if (this.touch) this.#enter(target);
    this.#pressed = target;
    this.#draw.down = true;
    this.#mark('active', target);
    // What a finger lands on has its capture before pointerdown, which can give it up, and no one hears of it until after.
    this.#landing = true;
    if (this.touch) this.#setCapture(target);
    this.#send('pointerdown', target, { buttons: 1 });
    this.#landing = false;
    this.#tellCapture();
    if (!this.touch) this.#mouseDown(target);
    if (isRange(target)) {
      this.#slidFrom = target.value;
      this.#slideAlong(target);
    }
    await this.wait(90);
  }

  /** Lets go, which clicks when it is still on what it pressed. */
  async release(): Promise<void> {
    const down = this.#pressed;
    if (!down) return;
    let up = document.elementFromPoint(this.#x, this.#y);
    this.#draw.down = false;
    this.#acted = performance.now();
    this.#mark('active', null);
    this.#send('pointerup', this.#held ?? up ?? down, { buttons: 0 });
    if (isRange(down) && down.value !== this.#slidFrom) down.dispatchEvent(new Event('change', { bubbles: true }));
    this.#pressed = null;
    this.#anchor = null;
    this.#setCapture(null);
    if (this.touch) {
      this.#leave();
      if (up && down.contains(up)) {
        this.#mouseDown(up);
        // A page that changes as a field loses focus has changed by the time a tap's click finds its target.
        await this.#frame();
        up = document.elementFromPoint(this.#x, this.#y);
      }
    }
    if (up) this.#mouse('mouseup', up);
    const both = chain(down).find((el) => el.contains(up));
    if (both && !both.closest(':disabled')) {
      // A click on a label makes the browser focus its control, with a ring, unless it has focus already.
      const nearest = both.closest(`label, ${FOCUSABLE}`);
      if (nearest instanceof HTMLLabelElement && nearest.control) this.#focus(nearest.control);
      this.#mouse('click', both, { detail: 1 });
    }
    await this.wait(60);
    if (!this.touch) this.#travel();
  }

  /** Moves to the target, then presses and lets go. */
  async click(target: Target, options?: { at?: [number, number]; ms?: number }): Promise<void> {
    await this.move(target, options);
    await this.wait(110);
    await this.press();
    await this.release();
  }

  /** Presses the target, carries it `by` px over `ms`, and lets go after `hold`. A `flick` lets go at full speed. */
  async drag(
    target: Target,
    by: [number, number],
    { at, ms = 700, hold = 0, flick }: { at?: [number, number]; ms?: number; hold?: number; flick?: boolean } = {},
  ): Promise<void> {
    await this.move(target, { at });
    await this.press();
    await this.move(undefined, { by, ms, flick });
    if (hold) await this.wait(hold);
    await this.release();
  }

  /** Takes a slider by its thumb and carries it to `value`. */
  async slide(target: Target, value: number, ms = 700): Promise<void> {
    const slider = this.find(target);
    if (!isRange(slider)) throw new Error(`${String(target)} is not a slider`);
    const { min, width, left } = this.#trackOf(slider);
    const spot = (at: number) => left + (at - min) * width;
    await this.move(slider, { at: [0, 0.5], by: [spot(slider.valueAsNumber) - slider.getBoundingClientRect().left, 0] });
    await this.wait(110);
    await this.press();
    await this.move(undefined, { by: [spot(value) - this.#x, 0], ms });
    await this.release();
  }

  /** Takes hold of a file, as if from outside the page, and carries it with every move until it drops it. */
  async carry(file: File): Promise<void> {
    this.#leave();
    this.#cargo = new DataTransfer();
    this.#cargo.items.add(file);
    this.#draw.file = file.name;
    this.#draw.down = true;
    await this.wait(300);
  }

  /** Lets go of the file. What is under it hears of the drop only if it takes files, as in the browser. */
  async drop(): Promise<void> {
    const target = document.elementFromPoint(this.#x, this.#y);
    this.#enter(target);
    if (target && this.#drag('dragover', target)) this.#leave();
    else if (target) this.#drag('drop', target);
    this.#cargo = null;
    this.#over = null;
    this.#draw.file = '';
    this.#draw.down = false;
    this.#acted = performance.now();
    await this.wait(60);
    if (!this.touch) this.#travel();
  }

  /** Types into whatever has focus, one key at a time. */
  async type(text: string, pace = 70): Promise<void> {
    // The pointer is out of the way of the words until it moves again, as it is on a computer.
    this.#draw.shown = false;
    for (const char of text) {
      const el = this.#focused();
      if (this.#keyEvent('keydown', el, char)) this.#edit(el, 'insertText', char);
      this.#keyEvent('keyup', el, char);
      this.#acted = performance.now();
      await this.wait(pace);
    }
  }

  /** Pastes text into whatever has focus. The visitor's own clipboard is never read or changed. */
  async paste(text: string): Promise<void> {
    const mac = navigator.platform.startsWith('Mac');
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    this.#draw.shown = true;
    this.#draw.key = this.touch ? 'Paste' : mac ? '⌘ V' : 'Ctrl V';
    await this.wait(still() ? 0 : 400);
    const el = this.#focused();
    const free = el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, composed: true, clipboardData }));
    if (free) this.#edit(el, 'insertFromPaste', text);
    this.#acted = performance.now();
    await this.wait(400);
    this.#draw.key = '';
  }

  /** Presses a named key, such as Tab or Escape, and shows its cap by the pointer. */
  async key(name: string, { show = name, ...init }: KeyboardEventInit & { show?: string } = {}): Promise<void> {
    this.#draw.shown = true;
    this.#draw.key = show;
    await this.wait(still() ? 0 : 160);
    const el = this.#focused();
    if (this.#keyEvent('keydown', el, name, init)) this.#keyDefault(el, name, init);
    await this.wait(260);
    this.#keyEvent('keyup', el, name, init);
    if (name === ' ' && el instanceof HTMLElement && el.matches('button, input[type="checkbox"]')) el.click();
    this.#acted = performance.now();
    this.#draw.key = '';
    await this.wait(140);
  }

  /** Scrolls what is under the pointer, down for a positive `by`, or `[across, down]`: a wheel for a mouse, a swipe for a finger. */
  async scroll(by: number | [number, number], ms = 600): Promise<void> {
    const [across, down] = typeof by === 'number' ? [0, by] : by;
    const under = document.elementFromPoint(this.#x, this.#y);
    const scroller = this.#scrollerFrom(under, across, down);
    if (this.touch) {
      // Once a swipe scrolls, the browser takes the pointer away from the page, and goes on sending touches.
      if (under) {
        this.#enter(under);
        this.#send('pointerdown', under, { buttons: 1 });
        this.#swipe('touchstart', under);
        this.#send('pointercancel', under, { buttons: 0 });
        this.#leave();
        this.#swiped = under;
      }
      this.#draw.down = true;
    }
    const from = this.spot;
    const carried = this.#carried();
    let done = 0;
    // The browser drops part of a pixel from each step, which adds up, so what is left over is carried on.
    const owed = { x: 0, y: 0 };
    await this.#during(ms, (t) => {
      const step = ease(t) - done;
      done += step;
      if (this.touch) {
        this.#x = from.x - across * done + carried().x;
        this.#y = from.y - down * done + carried().y;
        this.#show();
      }
      const free =
        !under?.isConnected ||
        (this.touch
          ? this.#swipe('touchmove', under)
          : under.dispatchEvent(
              new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: across * step, deltaY: down * step, ...this.#place() }),
            ));
      if (!free) return;
      owed.x += across * step;
      owed.y += down * step;
      const left = Math.round(owed.x);
      const top = Math.round(owed.y);
      scroller?.scrollBy({ left, top, behavior: 'instant' });
      if (scroller && this.#scrolled.has(scroller)) this.#scrolled.set(scroller, { x: scroller.scrollLeft, y: scroller.scrollTop });
      owed.x -= left;
      owed.y -= top;
    });
    if (this.#swiped) this.#swipe('touchend', this.#swiped);
    this.#swiped = null;
    this.#draw.down = false;
    if (!this.touch) this.#travel();
  }

  /** What the pointer is over. */
  get under(): Element | null {
    return document.elementFromPoint(this.#x, this.#y);
  }

  /** Where the pointer is in the window. */
  get spot(): { x: number; y: number } {
    return { x: this.#x, y: this.#y };
  }

  // ---------- Bringing things into view ----------

  /** The visitor may scroll the page while the hand is busy, and then the hand stays with the card. */
  #followScroll(): void {
    const follow = ({ target }: Event) => {
      const el = target === document ? document.scrollingElement : target;
      const last = el instanceof Element && this.#scrolled.get(el);
      if (!last) return;
      const now = { x: el.scrollLeft, y: el.scrollTop };
      this.#scrolled.set(el, now);
      if (this.#revealing) return;
      this.#carry(last.x - now.x, last.y - now.y);
    };
    document.addEventListener('scroll', follow, true);
    this.#undo.push(() => document.removeEventListener('scroll', follow, true));
  }

  /** Stays with the card while `el`, which holds it, slides aside for something else on the page. */
  async slideWith(el: HTMLElement): Promise<void> {
    const at = () => new DOMMatrixReadOnly(getComputedStyle(el).transform);
    let last = at();
    while (!this.#signal.aborted && el.getAnimations().length) {
      await new Promise(requestAnimationFrame);
      const now = at();
      this.#carry(now.e - last.e, now.f - last.f);
      last = now;
    }
  }

  #carry(x: number, y: number): void {
    this.#slid = { x: this.#slid.x + x, y: this.#slid.y + y };
    this.#x += x;
    this.#y += y;
    this.#show();
  }

  /** How far the page has carried the card from here on. */
  #carried(): () => { x: number; y: number } {
    const from = this.#slid;
    return () => ({ x: this.#slid.x - from.x, y: this.#slid.y - from.y });
  }

  /** Scrolls the page to an element, with the pointer out of the way, and waits for the scroll to end. */
  async #reveal(el: Element, block: ScrollLogicalPosition): Promise<void> {
    this.#leave();
    this.#draw.shown = false;
    this.#revealing = el;
    el.scrollIntoView({ block, behavior: still() ? 'instant' : 'smooth' });
    let last = NaN;
    let same = 0;
    await this.until(() => {
      const { top } = el.getBoundingClientRect();
      same = top === last ? same + 1 : 0;
      last = top;
      // A smooth scroll takes a few frames to set off, so one still frame does not mean that it is over.
      return same > 5;
    }, 3000).catch((error: unknown) => {
      if (error instanceof Stopped) throw error;
    });
    this.#revealing = null;
  }

  // ---------- Time ----------

  #frame(): Promise<number> {
    return new Promise((done, fail) => {
      requestAnimationFrame((now) => (this.#signal.aborted ? fail(new Stopped()) : done(now)));
    });
  }

  async #during(ms: number, step: (t: number) => void): Promise<void> {
    let last = performance.now();
    let gone = 0;
    let spare = MOST_DELAY;
    for (let t = 0; t < 1; ) {
      const now = await this.#frame();
      const since = Math.max(0, now - last);
      // A late frame delays the movement. Skipping ahead would jump over what the hand has to cross.
      const late = Math.min(spare, Math.max(0, since - TWO_FRAMES));
      spare -= late;
      gone += since - late;
      last = now;
      t = ms > 0 ? Math.min(1, gone / ms) : 1;
      step(t);
    }
    this.#acted = performance.now();
  }

  // ---------- Pointer events ----------

  #show(): void {
    this.#draw.x = this.#x;
    this.#draw.y = this.#y;
  }

  #place() {
    return { clientX: this.#x, clientY: this.#y, screenX: this.#x, screenY: this.#y, view: window };
  }

  #send(type: string, target: Element, init: PointerEventInit = {}): boolean {
    const inner = type === 'pointerenter' || type === 'pointerleave';
    return target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: !inner,
        cancelable: !inner,
        composed: true,
        pointerId: POINTER_ID,
        pointerType: this.touch ? 'touch' : 'mouse',
        isPrimary: true,
        button: type === 'pointermove' || inner ? -1 : 0,
        buttons: this.#pressed ? 1 : 0,
        pressure: this.#pressed ? 0.5 : 0,
        ...this.#place(),
        ...init,
      }),
    );
  }

  #mouse(type: string, target: Element, init: MouseEventInit = {}): boolean {
    const inner = type === 'mouseenter' || type === 'mouseleave';
    return target.dispatchEvent(new MouseEvent(type, { bubbles: !inner, cancelable: !inner, composed: true, ...this.#place(), ...init }));
  }

  /** A swipe's touch event, in a browser that has them. False when the page kept the swipe from scrolling. */
  #swipe(type: string, target: Element): boolean {
    if (typeof TouchEvent !== 'function' || typeof Touch !== 'function') return true;
    const finger = new Touch({ identifier: POINTER_ID, target, clientX: this.#x, clientY: this.#y });
    const touches = type === 'touchstart' || type === 'touchmove' ? [finger] : [];
    return target.dispatchEvent(
      new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches, targetTouches: touches, changedTouches: [finger] }),
    );
  }

  /** Whether the event was left alone, which for a dragover means that a drop here is not taken. */
  #drag(type: string, target: Element, init: DragEventInit = {}): boolean {
    return target.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: type !== 'dragleave', composed: true, dataTransfer: this.#cargo, ...this.#place(), ...init }),
    );
  }

  #travel(): void {
    const raw = this.#held ?? document.elementFromPoint(this.#x, this.#y);
    const card = raw?.closest('.pm-pair-card');
    const target = card && !card.contains(this.root) ? null : raw;
    this.#enter(target);
    if (!target) return;
    if (this.#cargo) {
      this.#drag('dragover', target);
      return;
    }
    this.#send('pointermove', target);
    if (isRange(this.#pressed)) this.#slideAlong(this.#pressed);
    if (!this.touch) this.#mouse('mousemove', target, { buttons: this.#pressed ? 1 : 0 });
    const to = this.#anchor && textAt(this.#x, this.#y);
    if (this.#anchor && to) getSelection()?.setBaseAndExtent(this.#anchor.offsetNode, this.#anchor.offset, to.offsetNode, to.offset);
  }

  #enter(next: Element | null): void {
    const last = this.#over?.isConnected ? this.#over : null;
    if (next === last) return;
    if (this.#cargo) {
      this.#over = next;
      // The browser says where a drag has gone before it says what it has left.
      if (next) this.#drag('dragenter', next, { relatedTarget: last });
      if (last) this.#drag('dragleave', last, { relatedTarget: next });
      return;
    }
    const was = chain(last);
    const now = chain(next);
    this.#over = next;
    if (last) {
      this.#send('pointerout', last, { relatedTarget: next });
      if (!this.touch) this.#mouse('mouseout', last, { relatedTarget: next });
      for (const el of was.filter((one) => !now.includes(one))) {
        this.#send('pointerleave', el, { relatedTarget: next });
        if (!this.touch) this.#mouse('mouseleave', el, { relatedTarget: next });
      }
    }
    if (next) {
      this.#send('pointerover', next, { relatedTarget: last });
      if (!this.touch) this.#mouse('mouseover', next, { relatedTarget: last });
      for (const el of now.filter((one) => !was.includes(one)).reverse()) {
        this.#send('pointerenter', el, { relatedTarget: last });
        if (!this.touch) this.#mouse('mouseenter', el, { relatedTarget: last });
      }
    }
    if (!this.touch) this.#mark('hover', next);
  }

  #leave(): void {
    this.#enter(null);
    this.#mark('hover', null);
  }

  #mouseDown(target: Element): void {
    this.#keyed = false;
    if (target.closest(':disabled')) return;
    if (!this.#mouse('mousedown', target, { buttons: 1, detail: 1 })) return;
    this.#focusFrom(target);
    if (!this.touch && !target.closest('button, input, textarea')) this.#anchor = textAt(this.#x, this.#y);
  }

  #mark(state: keyof typeof STATES, target: Element | null): void {
    const name = STATES[state];
    const now = chain(target);
    for (const el of document.querySelectorAll(`[${name}]`)) if (!now.includes(el)) el.removeAttribute(name);
    for (const el of now) el.setAttribute(name, '');
  }

  // ---------- Sliders, which the browser moves only for a real pointer ----------

  /** Where a slider's lowest value is, in px from the window's edge, and how wide one step of 1 is. */
  #trackOf(slider: HTMLInputElement): { min: number; left: number; width: number } {
    const box = slider.getBoundingClientRect();
    const thumb = parseFloat(getComputedStyle(slider).getPropertyValue('--thumb-w')) || 16;
    const min = Number(slider.min || 0);
    return { min, left: box.left + thumb / 2, width: (box.width - thumb) / (Number(slider.max || 100) - min) };
  }

  #slideAlong(slider: HTMLInputElement): void {
    const { min, left, width } = this.#trackOf(slider);
    const was = slider.value;
    slider.valueAsNumber = min + (this.#x - left) / width;
    if (slider.value !== was) slider.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // ---------- Pointer capture, which the browser refuses for a pointer it does not know ----------

  #setCapture(el: Element | null): void {
    this.#held = el;
    if (!this.#landing) this.#tellCapture();
  }

  #tellCapture(): void {
    const last = this.#told;
    const now = this.#held;
    if (last === now) return;
    this.#told = now;
    if (last?.isConnected) this.#send('lostpointercapture', last);
    if (now) this.#send('gotpointercapture', now);
  }

  #lendCapture(): void {
    const own = Element.prototype;
    const { setPointerCapture, releasePointerCapture, hasPointerCapture } = own;
    const held = () => this.#held;
    const hold = (el: Element | null) => this.#setCapture(el);
    own.setPointerCapture = function (id) {
      if (id === POINTER_ID) hold(this);
      else setPointerCapture.call(this, id);
    };
    own.releasePointerCapture = function (id) {
      if (id !== POINTER_ID) releasePointerCapture.call(this, id);
      else if (held() === this) hold(null);
    };
    own.hasPointerCapture = function (id) {
      return id === POINTER_ID ? held() === this : hasPointerCapture.call(this, id);
    };
    this.#undo.push(() => Object.assign(own, { setPointerCapture, releasePointerCapture, hasPointerCapture }));
  }

  /** A card that asks an element whether it is hovered, or focused by a key, hears about the hand too. */
  #lendStates(): void {
    const own = Element.prototype;
    const { matches } = own;
    Object.assign(own, {
      matches(this: Element, selector: string) {
        return matches.call(this, taught(selector));
      },
    });
    this.#undo.push(() => Object.assign(own, { matches }));
  }

  // ---------- Focus and keys ----------

  /** Until the visitor has clicked, the browser takes focus moved by a script for a keyboard's and draws its ring. */
  #lendFocus(): void {
    const own = HTMLElement.prototype;
    const { focus } = own;
    const byKey = () => this.#keyed;
    own.focus = function (options) {
      const quiet = !byKey() && !this.matches(TYPED);
      focus.call(this, quiet ? { focusVisible: false, ...options } : options);
    };
    this.#undo.push(() => Object.assign(own, { focus }));
  }

  /** Hears of focus before the card does, whether the hand or the card moved it. */
  #followFocus(): void {
    const follow = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement)) return;
      this.#hush(target);
      this.#mark('focus-visible', null);
      if (this.#keyed) target.setAttribute(STATES['focus-visible'], '');
    };
    document.addEventListener('focus', follow, true);
    this.#undo.push(() => document.removeEventListener('focus', follow, true));
  }

  /** The hand types, so a phone's own keyboard stays down. */
  #hush(el: HTMLElement): void {
    if (!el.matches(TYPED) || this.#fields.has(el)) return;
    this.#fields.set(el, el.getAttribute('inputmode'));
    el.inputMode = 'none';
  }

  #focused(): Element {
    return document.activeElement ?? document.body;
  }

  #focusFrom(target: Element): void {
    const el = target.closest<HTMLElement>(FOCUSABLE);
    this.#mark('focus-visible', null);
    if (el) this.#focus(el);
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  #focus(el: HTMLElement): void {
    if (document.activeElement === el) return;
    this.#hush(el);
    el.focus({ preventScroll: true });
    if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.selectionEnd !== null)) {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }

  #keyEvent(type: string, el: Element, key: string, init: KeyboardEventInit = {}): boolean {
    this.#keyed = true;
    const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key;
    return el.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, key, code, ...init }));
  }

  /** Edits a text field at its caret, as the browser does for a key: beforeinput, the change, then input. */
  #edit(el: Element, inputType: string, data: string): void {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || el.readOnly) return;
    const send = (type: string) =>
      el.dispatchEvent(new InputEvent(type, { bubbles: true, cancelable: type === 'beforeinput', composed: true, inputType, data }));
    if (!send('beforeinput')) return;
    const { selectionStart: start, selectionEnd: end, value, maxLength } = el;
    if (start === null || end === null) {
      // A number or email field does not say where its caret is, so it is taken to be at the end.
      el.value = value + data;
    } else {
      const fits = maxLength < 0 ? data : data.slice(0, Math.max(0, maxLength - value.length + end - start));
      if (!fits) return;
      el.setRangeText(fits, start, end, 'end');
    }
    send('input');
  }

  /** What the browser itself does with a key that nobody claimed. */
  #keyDefault(el: Element, key: string, { shiftKey }: KeyboardEventInit): void {
    if (key === 'Tab') {
      const stops = [...this.root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((one) => one.tabIndex >= 0 && one.checkVisibility());
      const next = stops[stops.indexOf(el as HTMLElement) + (shiftKey ? -1 : 1)];
      if (next) this.#focus(next);
    } else if (key === 'Enter' && el instanceof HTMLElement) {
      if (el.matches('button, a[href], summary')) el.click();
      else if (el instanceof HTMLTextAreaElement) this.#edit(el, 'insertLineBreak', '\n');
      else if (el instanceof HTMLInputElement) el.form?.requestSubmit();
    }
  }

  // ---------- Scrolling ----------

  /** The nearest thing that can go that way, as the browser picks it, stopping at one that contains its scroll. */
  #scrollerFrom(el: Element | null, across: number, down: number): Element | null {
    const sideways = Math.abs(across) > Math.abs(down);
    const by = sideways ? across : down;
    for (const one of chain(el)) {
      const style = getComputedStyle(one);
      const page = one === document.scrollingElement;
      if (!page && !/auto|scroll/.test(sideways ? style.overflowX : style.overflowY)) continue;
      const hidden = sideways ? one.scrollWidth - one.clientWidth : one.scrollHeight - one.clientHeight;
      const at = sideways ? one.scrollLeft : one.scrollTop;
      if ((by > 0 ? hidden - at : at) >= 1) return one;
      if (!page && (sideways ? style.overscrollBehaviorX : style.overscrollBehaviorY) !== 'auto' && hidden > 0) return null;
    }
    return null;
  }
}

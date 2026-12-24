/**
 * The hand that plays a card's demo: a drawn pointer that moves, presses, types and scrolls in one
 * side of the pair, through the same events a visitor's own hand sends.
 */

export type Side = 'without' | 'with';

/** A demo, played on the Without card and then, the same way, on the With card. */
export type Play = (hand: Hand) => Promise<void>;

/** What the hand is: a mouse, a finger, or whichever the visitor's own screen is used with. */
export type Pointer = 'mouse' | 'touch' | 'any';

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
}

/** Thrown out of whatever the hand is doing when the visitor takes over. */
export class Stopped extends Error {}

const POINTER_ID = 7001;
/** Whether the visitor asked for less motion. The module also loads on the server, which has no such thing. */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex], [contenteditable="true"]';
const TYPED = 'input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"]), textarea';

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const isRange = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === 'range';
const chain = (el: Element | null): Element[] => (el ? [el, ...chain(el.parentElement)] : []);

/** Scripted events never match :hover, :active or :focus-visible, so those rules also answer to these attributes. */
const STATES = { hover: 'data-hand-over', active: 'data-hand-down', 'focus-visible': 'data-hand-focus' } as const;

function* rulesIn(list: CSSRuleList): Generator<CSSRule> {
  for (const rule of list) {
    yield rule;
    if ('cssRules' in rule) yield* rulesIn(rule.cssRules as CSSRuleList);
  }
}

function* allRules(): Generator<CSSRule> {
  for (const sheet of document.styleSheets) {
    try {
      yield* rulesIn(sheet.cssRules);
    } catch {
      // Another site's sheet, such as an extension's, cannot be read and styles no demo.
    }
  }
}

function teachStyles(): void {
  for (const rule of allRules()) {
    if (!(rule instanceof CSSStyleRule) || rule.selectorText.includes('data-hand-')) continue;
    const taught = rule.selectorText.replace(
      /:(hover|active|focus-visible)(?![\w-])/g,
      (pseudo, name: keyof typeof STATES) => `:is(${pseudo}, [${STATES[name]}])`,
    );
    if (taught !== rule.selectorText) rule.selectorText = taught;
  }
}

/** Lets a mouse hover on a screen that has none, for as long as the demo runs. Returns the way back. */
function lendHover(): () => void {
  const lent: [MediaList, string][] = [];
  for (const rule of allRules()) {
    if (!(rule instanceof CSSMediaRule) || !/\(hover: hover\)/.test(rule.media.mediaText)) continue;
    lent.push([rule.media, rule.media.mediaText]);
    rule.media.mediaText = rule.media.mediaText.replace(/\((hover: hover|pointer: fine)\)/g, '(min-width: 0px)');
  }
  return () => {
    for (const [media, text] of lent) media.mediaText = text;
  };
}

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
  /** The value of the slider being held when it was pressed. */
  #slidFrom = '';
  #fields = new Map<HTMLElement, string>();
  #undo: (() => void)[] = [];

  constructor(draw: Drawing, pointer: Pointer, signal: AbortSignal) {
    const noHover = matchMedia('(hover: none)').matches;
    this.touch = pointer === 'touch' || (pointer === 'any' && noHover);
    this.#draw = draw;
    this.#signal = signal;
    draw.touch = this.touch;
    teachStyles();
    if (!this.touch && noHover) this.#undo.push(lendHover());
    this.#lendCapture();
  }

  // ---------- For the player ----------

  /** Starts on a side, with the pointer coming from where it was, or from `from`. */
  async start(side: Side, root: HTMLElement, from?: { x: number; y: number }): Promise<void> {
    this.side = side;
    this.root = root;
    const card = root.closest<HTMLElement>('.pm-pair-card') ?? root;
    const box = card.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) {
      await this.#reveal(card, 'center');
      const now = card.getBoundingClientRect();
      from = { x: now.left + now.width / 2, y: Math.min(now.bottom, innerHeight) - 40 };
    }
    if (from) {
      this.#x = from.x;
      this.#y = from.y;
    }
    this.#show();
    this.#draw.shown = true;
    await this.wait(260);
  }

  /** Lets go of everything. With the visitor's own pointer, what is under it now hears that it is there. */
  end(visitor?: PointerEvent): void {
    if (this.#pressed) this.#send('pointercancel', this.#held ?? this.#pressed, { buttons: 0 });
    this.#setCapture(null);
    this.#mark('active', null);
    this.#pressed = null;
    this.#leave();
    if (visitor?.pointerType === 'mouse') {
      this.#x = visitor.clientX;
      this.#y = visitor.clientY;
      this.#enter(document.elementFromPoint(this.#x, this.#y));
      this.#mark('hover', null);
    }
    for (const name of Object.values(STATES)) {
      for (const el of document.querySelectorAll(`[${name}]`)) el.removeAttribute(name);
    }
    for (const [field, mode] of this.#fields) {
      field.inputMode = mode;
      // A phone opens its keyboard for a field when a tap focuses it, and not when it already has focus.
      if (visitor && visitor.pointerType !== 'mouse') field.blur();
    }
    for (const undo of this.#undo) undo();
    Object.assign(this.#draw, { shown: false, down: false, key: '' });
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
  }

  /**
   * Moves in a straight line to where the target is when it sets off, as a person aims.
   * `at` is the spot inside it, from 0 to 1 each way. `by` moves on from there, in px.
   */
  async move(target?: Target, { at = [0.5, 0.5], by = [0, 0], ms }: { at?: [number, number]; by?: [number, number]; ms?: number } = {}): Promise<void> {
    const el = target && this.find(target);
    const aim = () => {
      const box = el ? el.getBoundingClientRect() : { left: this.#x, top: this.#y, width: 0, height: 0 };
      return { x: box.left + box.width * at[0] + by[0], y: box.top + box.height * at[1] + by[1] };
    };
    const from = { x: this.#x, y: this.#y };
    let to = aim();
    if (el && !this.#pressed && (to.y < 0 || to.y > innerHeight)) {
      await this.#reveal(el, 'nearest');
      to = aim();
    }
    this.#draw.shown = true;
    const time = ms ?? Math.min(900, 260 + Math.hypot(to.x - from.x, to.y - from.y) * 0.9);
    // A finger in the air touches nothing, so nothing hears of it until it lands.
    const heard = !this.touch || this.#pressed !== null;
    await this.#during(time, (t) => {
      this.#x = from.x + (to.x - from.x) * ease(t);
      this.#y = from.y + (to.y - from.y) * ease(t);
      // Without motion the pointer hops, unless it is holding something that has to move with it.
      if (!still() || this.#pressed || t === 1) this.#show();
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
    this.#send('pointerdown', target, { buttons: 1 });
    if (this.touch && !this.#held) this.#setCapture(target);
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
    const up = document.elementFromPoint(this.#x, this.#y);
    this.#draw.down = false;
    this.#mark('active', null);
    this.#send('pointerup', this.#held ?? up ?? down, { buttons: 0 });
    if (isRange(down) && down.value !== this.#slidFrom) down.dispatchEvent(new Event('change', { bubbles: true }));
    this.#pressed = null;
    this.#setCapture(null);
    if (this.touch) {
      this.#leave();
      if (up && down.contains(up)) this.#mouseDown(up);
    }
    if (up) this.#mouse('mouseup', up);
    const both = chain(down).find((el) => el.contains(up));
    if (both && !both.closest(':disabled')) this.#mouse('click', both, { detail: 1 });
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

  /** Presses the target, carries it `by` px over `ms`, and lets go after `hold`. */
  async drag(target: Target, by: [number, number], { at, ms = 700, hold = 0 }: { at?: [number, number]; ms?: number; hold?: number } = {}): Promise<void> {
    await this.move(target, { at });
    await this.press();
    await this.move(undefined, { by, ms });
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

  /** Clicks a text field and puts the caret, or a selection, where it is asked to. The end is the default. */
  async caret(target: Target, start?: number, end = start): Promise<void> {
    await this.click(target);
    const field = this.find(target);
    if (start === undefined || end === undefined) return;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.setSelectionRange(start, end);
    await this.wait(200);
  }

  /** Types into whatever has focus, one key at a time. */
  async type(text: string, pace = 70): Promise<void> {
    // The pointer is out of the way of the words until it moves again, as it is on a computer.
    this.#draw.shown = false;
    for (const char of text) {
      const el = this.#focused();
      if (this.#keyEvent('keydown', el, char)) this.#edit(el, 'insertText', char);
      this.#keyEvent('keyup', el, char);
      await this.wait(pace);
    }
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
    this.#draw.key = '';
    await this.wait(140);
  }

  /** Scrolls what is under the pointer, down for a positive `by`: a wheel for a mouse, a swipe for a finger. */
  async scroll(by: number, ms = 600): Promise<void> {
    const under = document.elementFromPoint(this.#x, this.#y);
    const scroller = this.#scrollerFrom(under, by);
    if (this.touch) {
      // Once a swipe scrolls, the browser takes the pointer away from the page.
      if (under) {
        this.#enter(under);
        this.#send('pointerdown', under, { buttons: 1 });
        this.#send('pointercancel', under, { buttons: 0 });
        this.#leave();
      }
      this.#draw.down = true;
    }
    const from = this.#y;
    let done = 0;
    await this.#during(ms, (t) => {
      const step = by * ease(t) - done;
      done += step;
      if (this.touch) {
        this.#y = from - by * ease(t);
        this.#show();
      }
      const free =
        this.touch ||
        !under?.isConnected ||
        under.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: step, ...this.#place() }));
      if (free) scroller?.scrollBy({ top: step, behavior: 'instant' });
    });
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

  /** Scrolls the page to an element, with the pointer out of the way, and waits for the scroll to end. */
  async #reveal(el: Element, block: ScrollLogicalPosition): Promise<void> {
    this.#leave();
    this.#draw.shown = false;
    el.scrollIntoView({ block, behavior: still() ? 'instant' : 'smooth' });
    let last = NaN;
    let since = 0;
    await this.until(() => {
      const { top } = el.getBoundingClientRect();
      const now = performance.now();
      // A smooth scroll may take a few frames to set off, so one still frame does not mean it is over.
      if (top !== last) since = now;
      last = top;
      return now - since > 100;
    }, 1500).catch((error: unknown) => {
      if (error instanceof Stopped) throw error;
    });
  }

  // ---------- Time ----------

  #frame(): Promise<number> {
    return new Promise((done, fail) => {
      requestAnimationFrame((now) => (this.#signal.aborted ? fail(new Stopped()) : done(now)));
    });
  }

  async #during(ms: number, step: (t: number) => void): Promise<void> {
    const from = performance.now();
    for (let t = 0; t < 1; ) {
      const now = await this.#frame();
      t = ms > 0 ? Math.min(1, Math.max(0, (now - from) / ms)) : 1;
      step(t);
    }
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

  #travel(): void {
    const target = this.#held ?? document.elementFromPoint(this.#x, this.#y);
    this.#enter(target);
    if (!target) return;
    this.#send('pointermove', target);
    if (isRange(this.#pressed)) this.#slideAlong(this.#pressed);
    if (!this.touch) this.#mouse('mousemove', target, { buttons: this.#pressed ? 1 : 0 });
  }

  #enter(next: Element | null): void {
    const last = this.#over?.isConnected ? this.#over : null;
    if (next === last) return;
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
    if (target.closest(':disabled')) return;
    if (this.#mouse('mousedown', target, { buttons: 1, detail: 1 })) this.#focusFrom(target);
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
    const last = this.#held;
    if (last === el) return;
    this.#held = el;
    if (last?.isConnected) this.#send('lostpointercapture', last);
    if (el) this.#send('gotpointercapture', el);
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

  // ---------- Focus and keys ----------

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
    if (el.matches(TYPED) && !this.#fields.has(el)) {
      // The hand types, so a phone's own keyboard stays down.
      this.#fields.set(el, el.inputMode);
      el.inputMode = 'none';
    }
    el.focus({ preventScroll: true });
    if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.selectionEnd !== null)) {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }

  #keyEvent(type: string, el: Element, key: string, init: KeyboardEventInit = {}): boolean {
    const code = /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key;
    return el.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, key, code, ...init }));
  }

  /** Edits a text field at its caret, as the browser does for a key: beforeinput, the change, then input. */
  #edit(el: Element, inputType: string, data: string): void {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) || el.readOnly) return;
    const send = (type: string) =>
      el.dispatchEvent(new InputEvent(type, { bubbles: true, cancelable: type === 'beforeinput', composed: true, inputType, data: data || null }));
    if (!send('beforeinput')) return;
    const { selectionStart: start, selectionEnd: end, value, maxLength } = el;
    if (start === null || end === null) {
      // A number or email field does not say where its caret is, so it is taken to be at the end.
      el.value = data ? value + data : value.slice(0, -1);
    } else {
      if (data && maxLength >= 0 && value.length - (end - start) >= maxLength) return;
      el.setRangeText(data, data || start < end ? start : Math.max(0, start - 1), end, 'end');
    }
    send('input');
  }

  /** What the browser itself does with a key that nobody claimed. */
  #keyDefault(el: Element, key: string, { shiftKey }: KeyboardEventInit): void {
    if (key === 'Tab') {
      const stops = [...this.root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((one) => one.tabIndex >= 0 && one.checkVisibility());
      const next = stops[stops.indexOf(el as HTMLElement) + (shiftKey ? -1 : 1)];
      if (!next) return;
      this.#focus(next);
      this.#mark('focus-visible', null);
      next.setAttribute(STATES['focus-visible'], '');
    } else if (key === 'Backspace') {
      this.#edit(el, 'deleteContentBackward', '');
    } else if (key === 'Enter' && el instanceof HTMLElement) {
      if (el.matches('button, a[href], summary')) el.click();
      else if (el instanceof HTMLTextAreaElement) this.#edit(el, 'insertLineBreak', '\n');
      else if (el instanceof HTMLInputElement) el.form?.requestSubmit();
    }
  }

  // ---------- Scrolling ----------

  /** The nearest thing that can go that way, as the browser picks it, stopping at one that contains its scroll. */
  #scrollerFrom(el: Element | null, by: number): Element | null {
    for (const one of chain(el)) {
      const { overflowY, overscrollBehaviorY } = getComputedStyle(one);
      const page = one === document.scrollingElement;
      if (!page && !/auto|scroll/.test(overflowY)) continue;
      const room = by > 0 ? one.scrollHeight - one.clientHeight - one.scrollTop : one.scrollTop;
      if (room >= 1) return one;
      if (!page && overscrollBehaviorY !== 'auto' && one.scrollHeight > one.clientHeight) return null;
    }
    return null;
  }
}

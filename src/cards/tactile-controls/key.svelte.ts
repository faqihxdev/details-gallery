/** How much a control moves on the first press, the second, and so on. It settles at the last. */
const STRENGTHS = [1, 0.7, 0.45, 0.25];

/** After a pause this long, the next press is a first press again. */
export const REST_MS = 1500;

/** A tap can be over before one frame is drawn, so a press stays down at least this long. */
const DOWN_MS = 70;

/** One control: whether it is down, and how strongly it moves. */
export class Key {
  down = $state(false);
  /** Pressed since the pointer or the focus arrived, so its hover hint has nothing left to say. */
  spent = $state(false);
  strength = $state(STRENGTHS[0]);

  /** Presses in a row, the latest included. */
  streak = 0;
  /** When the press being made began, on the clock of performance.now(). Null when nothing pressed it, as with a screen reader. */
  startedAt: number | null = null;
  /** True until the finger or the key comes up. */
  held = false;

  private readonly onDown: (at: number) => void;
  private lastAt = -Infinity;
  private downAt = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(onDown: (at: number) => void) {
    this.onDown = onDown;
  }

  /** The control did its work. A press that was called off never gets here, so it does not count. */
  activate() {
    this.streak = this.nextStreak();
    this.strength = STRENGTHS[Math.min(this.streak, STRENGTHS.length) - 1];
    this.lastAt = performance.now();
  }

  /** Listens on the control, and on the window for a press that ends somewhere else. */
  attach = (node: HTMLElement) => {
    const stop = new AbortController();
    const options = { signal: stop.signal, passive: true };
    const isPress = (e: KeyboardEvent) => e.key === ' ' || (e.key === 'Enter' && node instanceof HTMLButtonElement);

    node.addEventListener('pointerenter', this.arrive, options);
    // A click moves the focus too, and that is not an arrival.
    node.addEventListener('focusin', (e) => (e.target as Element).matches(':focus-visible') && this.arrive(), options);
    node.addEventListener('pointerdown', (e) => e.button === 0 && this.press(e.timeStamp), options);
    node.addEventListener('keydown', (e) => isPress(e) && this.press(e.timeStamp), options);
    for (const end of ['pointerup', 'keyup']) window.addEventListener(end, this.lift, options);
    for (const end of ['pointerleave', 'pointercancel', 'focusout']) node.addEventListener(end, this.callOff, options);
    window.addEventListener('blur', this.callOff, options);

    return () => {
      stop.abort();
      clearTimeout(this.timer);
    };
  };

  private nextStreak = () => (performance.now() - this.lastAt < REST_MS ? this.streak + 1 : 1);

  private freshen() {
    this.strength = STRENGTHS[Math.min(this.nextStreak(), STRENGTHS.length) - 1];
  }

  private arrive = () => {
    this.spent = false;
    this.freshen();
  };

  private press(at: number) {
    clearTimeout(this.timer);
    this.held = true;
    this.down = true;
    this.spent = true;
    this.freshen();
    this.downAt = performance.now();
    this.startedAt = at;
    this.onDown(at);
  }

  private lift = () => {
    if (!this.held) return;
    this.held = false;
    this.timer = setTimeout(() => (this.down = false), DOWN_MS - (performance.now() - this.downAt));
  };

  private callOff = () => {
    if (this.held) this.startedAt = null;
    this.lift();
  };
}

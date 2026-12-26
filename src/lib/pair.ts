/**
 * Pair page controller:
 * - Notes panel (open/close, outside click, Esc)
 * - Lights the foil on the With card from a lamp at the pointer. The card lies still, so
 *   the light moves only when the lamp does.
 */

import { onActivity, touchActivity } from './activity';
import { isBookmarked, onBookmarksElsewhere, setBookmark } from './bookmarks';
import { isLanding, onFlight, whenLanded } from './flight';
import { onTilt, tilt } from './tilt';
import { playTactile } from './tactile-audio';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

let activeCleanup: (() => void) | null = null;

export function mountPair(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const stage = document.querySelector<HTMLElement>('[data-pm-stage]');
  if (!stage) return;

  const notesBtn = document.querySelector<HTMLButtonElement>('[data-pm-notes-btn]');
  const notesPanel = document.getElementById('pm-notes');
  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = rmQuery.matches;

  const listeners: (() => void)[] = [];
  const on = (el: EventTarget, ev: string, fn: EventListener, opts?: AddEventListenerOptions) => {
    el.addEventListener(ev, fn, opts);
    listeners.push(() => el.removeEventListener(ev, fn, opts));
  };

  // --- Floating Notes popover ---
  let notesOpen = false;
  let hideTimer = 0;
  let cancelNotesSound: (() => void) | null = null;
  const notesBody = notesPanel?.querySelector<HTMLElement>('.pm-notes-body') ?? null;
  const notesBeside = () => window.matchMedia('(min-width: 87.5em) and (min-height: 600px)').matches;

  function setNotes(open: boolean, { focus = false, quiet = false } = {}) {
    if (!notesBtn || !notesPanel || open === notesOpen) return;
    notesOpen = open;
    notesBtn.setAttribute('aria-expanded', String(open));
    notesPanel.inert = !open;
    window.clearTimeout(hideTimer);
    cancelNotesSound?.();
    cancelNotesSound = null;
    if (open) {
      notesPanel.hidden = false;
      if (focus) notesBody?.focus({ preventScroll: true });
      requestAnimationFrame(() => notesPanel.classList.add('is-open'));
      if (!quiet) cancelNotesSound = playTactile(notesBtn, 'sheet', reduce ? undefined : { at: performance.now() + 150 });
    } else {
      notesPanel.classList.remove('is-open');
      hideTimer = window.setTimeout(() => {
        if (!notesOpen) notesPanel.hidden = true;
      }, 190);
      if (!quiet) cancelNotesSound = playTactile(notesBtn, 'tidy', reduce ? undefined : { at: performance.now() + 118 });
    }
  }

  if (notesBtn && notesPanel) {
    notesPanel.inert = true;
    on(notesBtn, 'click', (e) => setNotes(!notesOpen, { focus: (e as MouseEvent).detail === 0 }));
    on(notesBtn, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (!notesOpen) return;
      if (ke.key === 'Tab' && !ke.shiftKey) {
        ke.preventDefault();
        notesBody?.focus({ preventScroll: true });
      } else if (ke.key === 'ArrowDown' || ke.key === 'ArrowUp' || ke.key === 'PageDown' || ke.key === 'PageUp') {
        if (!notesBody || notesBody.scrollHeight <= notesBody.clientHeight) return;
        ke.preventDefault();
        const step = ke.key.startsWith('Page') ? notesBody.clientHeight * 0.88 : 56;
        notesBody.scrollBy({ top: ke.key.endsWith('Up') ? -step : step, behavior: reduce ? 'auto' : 'smooth' });
      }
    });
    on(notesPanel, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Tab' && ke.shiftKey && ke.target === notesBody) {
        ke.preventDefault();
        notesBtn.focus({ preventScroll: true });
      }
    });
    for (const el of [notesBtn, notesPanel]) {
      on(el, 'focusout', (e) => {
        if (!notesOpen) return;
        const next = (e as FocusEvent).relatedTarget as Node | null;
        if (next && (notesPanel.contains(next) || notesBtn.contains(next))) return;
        if (next && (!notesBeside() || !stage.contains(next))) setNotes(false);
      });
    }
    on(document, 'pointerdown', (e) => {
      if (!notesOpen) return;
      const target = e.target as Node | null;
      if (!target || notesPanel.contains(target) || notesBtn.contains(target)) return;
      if (notesBeside() && stage.contains(target)) return;
      setNotes(false);
    });
    on(document, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Escape' && !ke.defaultPrevented && notesOpen) {
        ke.preventDefault();
        setNotes(false);
        notesBtn.focus();
      }
    });
  }

  // --- Bookmark: the chip in the bar marks this card ---
  const markChip = document.querySelector<HTMLButtonElement>('[data-pm-mark]');
  const markSlug = markChip?.dataset.pmMark ?? '';
  const showMark = () => {
    if (!markChip) return;
    const marked = isBookmarked(markSlug);
    markChip.setAttribute('aria-pressed', String(marked));
    markChip.title = marked ? 'Remove bookmark' : 'Bookmark';
  };
  if (markChip && markSlug) {
    showMark();
    on(markChip, 'click', () => {
      const marked = !isBookmarked(markSlug);
      setBookmark(markSlug, marked);
      showMark();
      playTactile(markChip, 'ribbon', marked ? undefined : { size: 1.2, level: -3 });
      if (reduce) return;
      markChip.querySelector('svg')?.animate([{ transform: 'translateY(-2px) scale(1.4)' }, { transform: 'none' }], {
        duration: 420,
        easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
      });
    });
    listeners.push(onBookmarksElsewhere(showMark));
  }

  // --- Enhance Without / With cards with foil + grain layers ---
  let activeWithCard: HTMLElement | null = null;
  // Light is written on the foil layers only, so a frame of shimmer does not restyle the demo.
  let layers: HTMLElement[] = [];
  let withCleanup: (() => void) | null = null;
  /** Where the pointer is in the window, or null when it is off the mat. */
  let pointer: { x: number; y: number } | null = null;
  /** The room's light when no lamp is held over the card: high and to the left. */
  const REST = { x: 0.32, y: 0.14 };
  let targetMx = REST.x;
  let targetMy = REST.y;
  // The light comes in from beyond the top-left corner, so a card catches it once as it arrives.
  let curMx = -0.2;
  let curMy = -0.2;
  // Starts at the resting level the stylesheet gives the card, so the light rises from it.
  let curFoil = 0.3;
  let targetFoil = 0.45;

  function ensureCardFx() {
    const withCard = stage!.querySelector<HTMLElement>('.pm-with');
    if (!withCard) return;

    if (withCard !== activeWithCard) {
      if (withCleanup) {
        withCleanup();
        withCleanup = null;
      }
      activeWithCard = withCard;
      withCard.dataset.light = 'lamp';
      layers =Array.from(withCard.querySelectorAll<HTMLElement>('.pm-foil-base, .pm-foil-tex, .pm-foil-glare'));

      // The card catches the light of a pointer anywhere on the mat: brightest under it,
      // and from the side that faces it when the pointer is somewhere else. A finger has
      // no hover, so it lights the card only while it is on it.
      const mat = withCard.closest<HTMLElement>('.pm-mat') ?? withCard;
      const onMove = (e: Event) => {
        const pe = e as PointerEvent;
        if (pe.pointerType === 'touch' && !withCard.contains(pe.target as Node)) return;
        pointer = { x: pe.clientX, y: pe.clientY };
      };
      const onEnd = (e: Event) => {
        if (e.type === 'pointerleave' || (e as PointerEvent).pointerType === 'touch') pointer = null;
      };
      const moves = ['pointermove', 'pointerdown'] as const;
      const leaves = ['pointerleave', 'pointerup', 'pointercancel'] as const;
      for (const name of moves) mat.addEventListener(name, onMove, { passive: true });
      for (const name of leaves) mat.addEventListener(name, onEnd, { passive: true });
      withCleanup = () => {
        for (const name of moves) mat.removeEventListener(name, onMove);
        for (const name of leaves) mat.removeEventListener(name, onEnd);
        pointer = null;
      };
    }
  }

  ensureCardFx();

  // --- Ambient and pointer-tracked foil on the With card ---
  let raf = 0;
  let destroyed = false;
  let lastStep = 0;
  let shown = '';

  const light = (foil: string, px: string, py: string, mx: string, my: string) => {
    const key = `${foil}|${px}|${py}|${mx}|${my}`;
    if (key === shown) return;
    shown = key;
    for (const layer of layers) {
      layer.style.setProperty('--foil', foil);
      layer.style.setProperty('--px', px);
      layer.style.setProperty('--py', py);
      layer.style.setProperty('--tx', px);
      layer.style.setProperty('--ty', py);
      layer.style.setProperty('--mx', mx);
      layer.style.setProperty('--my', my);
    }
  };

  // How far a value closes on its target in one frame. The rates are per frame at 60 Hz;
  // scaling by the real frame time keeps the light as quick on a 120 Hz screen as on a slow one.
  const ease = (rate: number, frames: number) => 1 - Math.pow(1 - rate, frames);

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    if (!activeWithCard || !activeWithCard.isConnected) {
      ensureCardFx();
      shown = '';
    }
    const card = activeWithCard;
    const frames = lastStep ? clamp((now - lastStep) / (1000 / 60), 0.25, 4) : 1;
    lastStep = now;
    if (card && card.isConnected) {
      if (reduce) {
        light('0.5', `${50 + (REST.x - 0.5) * 64}%`, `${50 + (REST.y - 0.5) * 60}%`, `${REST.x * 100}%`, `${REST.y * 100}%`);
        lastStep = 0;
        return;
      }

      if (document.visibilityState === 'visible') {
        const box = pointer ? card.getBoundingClientRect() : null;
        if (pointer && box && box.width && box.height) {
          const u = (pointer.x - box.left) / box.width;
          const v = (pointer.y - box.top) / box.height;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
            targetMx = u;
            targetMy = v;
            targetFoil = 1;
          } else {
            // Beyond the card: the light sits at the edge nearest the pointer and fades with distance.
            const far = Math.hypot(Math.max(0, -u, u - 1) * box.width, Math.max(0, -v, v - 1) * box.height);
            const near = clamp(1 - far / (box.width * 1.5), 0, 1);
            targetMx = clamp(u, 0.05, 0.95);
            targetMy = clamp(v, 0.05, 0.95);
            targetFoil = 0.45 + near * 0.3;
          }
        } else {
          // A phone that is tipped turns the card under the room's light.
          const lean = tilt();
          targetMx = lean ? REST.x + lean.x * 0.45 : REST.x;
          targetMy = lean ? REST.y + lean.y * 0.45 : REST.y;
          targetFoil = lean ? 0.8 : 0.45;
        }
        curMx += (targetMx - curMx) * ease(0.14, frames);
        curMy += (targetMy - curMy) * ease(0.14, frames);
        curFoil += (targetFoil - curFoil) * ease(0.12, frames);

        const px = clamp(50 + (curMx - 0.5) * 64, 4, 96);
        const py = clamp(50 + (curMy - 0.5) * 60, 4, 96);

        light(curFoil.toFixed(3), `${px.toFixed(1)}%`, `${py.toFixed(1)}%`, `${(curMx * 100).toFixed(1)}%`, `${(curMy * 100).toFixed(1)}%`);

        const atRest =
          Math.abs(targetMx - curMx) < 0.002 &&
          Math.abs(targetMy - curMy) < 0.002 &&
          Math.abs(targetFoil - curFoil) < 0.004;
        if (atRest) {
          lastStep = 0;
          return;
        }
      }
    }

    raf = requestAnimationFrame(step);
  };

  // A card that is still flying in is a picture of itself: lighting the real one behind it
  // would only take frames from the flight. The light starts when the card has landed.
  let landedYet = !isLanding();
  const wake = () => {
    if (landedYet && !raf && !destroyed && !reduce) raf = requestAnimationFrame(step);
  };
  const stopWaking = onActivity(wake);
  const stopTilt = onTilt(touchActivity);
  if (landedYet) {
    touchActivity();
  } else {
    void whenLanded().then(() => {
      landedYet = true;
      if (!destroyed) touchActivity();
    });
  }

  const onRmChange = (e: MediaQueryListEvent) => {
    reduce = e.matches;
    if (!raf && !destroyed) raf = requestAnimationFrame(step);
  };
  rmQuery.addEventListener('change', onRmChange);

  onFlight((cue) => {
    if (cue.kind === 'touch') {
      return playTactile(stage.querySelector(`.pm-${cue.card}`) ?? stage, 'land', {
        at: cue.at,
        level: cue.card === 'with' ? 0 : -5,
        size: cue.card === 'with' ? 1.1 : 1,
      });
    }
    if (cue.kind === 'turn') {
      return playTactile(stage.querySelector('.pm-with') ?? stage, 'snap', { at: cue.at });
    }
    if (cue.kind === 'leave') {
      return playTactile(stage, 'sweep', {
        at: cue.at,
        size: 0.85,
        level: -2,
        pan: cue.way === 'next' ? -0.18 : 0.18,
      });
    }
  });

  activeCleanup = () => {
    destroyed = true;
    stopWaking();
    stopTilt();
    if (raf) cancelAnimationFrame(raf);
    window.clearTimeout(hideTimer);
    cancelNotesSound?.();
    cancelNotesSound = null;
    if (withCleanup) withCleanup();
    rmQuery.removeEventListener('change', onRmChange);
    for (const off of listeners) off();
  };
}

export function unmountPair(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}

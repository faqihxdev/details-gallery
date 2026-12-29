/**
 * Pair page controller:
 * - Notes panel (open/close, outside click, Esc)
 * - Lights the foil on the With card while a pointer is on it or a phone is tipped, and once
 *   as the card arrives. A card left alone has no light on it.
 */

import { onActivity, touchActivity } from './activity';
import { isBookmarked, onBookmarksElsewhere, setBookmark } from './bookmarks';
import { isLanding, onFlight, whenLanded } from './flight';
import { LAMP, lightOf, onTilt, tilt, type Light } from './tilt';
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
      if (!quiet) cancelNotesSound = playTactile(notesBtn, 'sheet', { own: true, ...(reduce ? {} : { at: performance.now() + 150 }) });
    } else {
      notesPanel.classList.remove('is-open');
      hideTimer = window.setTimeout(() => {
        if (!notesOpen) notesPanel.hidden = true;
      }, 190);
      if (!quiet) cancelNotesSound = playTactile(notesBtn, 'tidy', { own: true, ...(reduce ? {} : { at: performance.now() + 118 }) });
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
    /** Back to deck, Previous or Next. Notes then leaves with the page, and is not closed first. */
    const leadsAway = (to: Node) => to instanceof Element && to.closest('.pm-bar a') !== null;
    for (const el of [notesBtn, notesPanel]) {
      on(el, 'focusout', (e) => {
        if (!notesOpen) return;
        const next = (e as FocusEvent).relatedTarget as Node | null;
        if (next && (leadsAway(next) || notesPanel.contains(next) || notesBtn.contains(next))) return;
        // A press on something in a card that takes no focus gives it to the page around the cards.
        const onCards = next !== null && (stage.contains(next) || next.contains(stage));
        // A demo goes on under open Notes, and moves the focus as it types and presses.
        if (onCards && (notesBeside() || document.querySelector('.pm-hand:popover-open'))) return;
        if (next) setNotes(false);
      });
    }
    on(document, 'pointerdown', (e) => {
      if (!notesOpen || !e.isTrusted) return;
      const target = e.target as Node | null;
      if (!target || leadsAway(target) || notesPanel.contains(target) || notesBtn.contains(target)) return;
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
      playTactile(markChip, 'ribbon', { own: true, ...(marked ? {} : { size: 1.2, level: -3 }) });
      if (reduce) return;
      markChip.querySelector('svg')?.animate([{ transform: 'translateY(-2px) scale(1.4)' }, { transform: 'none' }], {
        duration: 420,
        easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
      });
    });
    listeners.push(onBookmarksElsewhere(showMark));
  }

  // --- The light on the With card ---
  let activeWithCard: HTMLElement | null = null;
  let light: Light | null = null;
  let withCleanup: (() => void) | null = null;
  /** Where the pointer is in the window, or null when it is off the mat. */
  let pointer: { x: number; y: number } | null = null;
  let targetMx = LAMP.x;
  let targetMy = LAMP.y;
  let curMx = LAMP.x;
  let curMy = LAMP.y;
  let curFoil = 0;
  let targetFoil = 0;
  /** A light passes over the card once as it arrives, for this long, in milliseconds. */
  const GREETING = 900;
  let greetedAt = 0;

  function ensureCardFx() {
    const withCard = stage!.querySelector<HTMLElement>('.pm-with');
    if (!withCard) return;

    if (withCard !== activeWithCard) {
      if (withCleanup) {
        withCleanup();
        withCleanup = null;
      }
      activeWithCard = withCard;
      light = lightOf(withCard);

      // The card catches the light of a pointer on it, and a little of one that is close by.
      // A finger has no hover, so it lights the card only while it is on it. The hand of a
      // demo is not a pointer, and leaves the light with the reader.
      const mat = withCard.closest<HTMLElement>('.pm-mat') ?? withCard;
      const onMove = (e: Event) => {
        const pe = e as PointerEvent;
        if (!pe.isTrusted) return;
        if (pe.pointerType === 'touch' && !withCard.contains(pe.target as Node)) return;
        pointer = { x: pe.clientX, y: pe.clientY };
      };
      // A finger that is lifted or called off leaves too. The mat reaches the edges of the window.
      const onLeave = (e: Event) => {
        if (!e.isTrusted) return;
        pointer = null;
        wake();
      };
      const moves = ['pointermove', 'pointerdown'] as const;
      for (const name of moves) mat.addEventListener(name, onMove, { passive: true });
      mat.addEventListener('pointerleave', onLeave);
      window.addEventListener('blur', onLeave);
      withCleanup = () => {
        for (const name of moves) mat.removeEventListener(name, onMove);
        mat.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('blur', onLeave);
        pointer = null;
      };
    }
  }

  ensureCardFx();

  let raf = 0;
  let destroyed = false;
  let lastStep = 0;

  // How far a value closes on its target in one frame. The rates are per frame at 60 Hz;
  // scaling by the real frame time keeps the light as quick on a 120 Hz screen as on a slow one.
  const ease = (rate: number, frames: number) => 1 - Math.pow(1 - rate, frames);

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    if (!activeWithCard || !activeWithCard.isConnected) ensureCardFx();
    const card = activeWithCard;
    const frames = lastStep ? clamp((now - lastStep) / (1000 / 60), 0.25, 4) : 1;
    lastStep = now;
    if (card && card.isConnected && light && document.visibilityState === 'visible') {
      const box = pointer ? card.getBoundingClientRect() : null;
      const u = pointer && box ? (pointer.x - box.left) / box.width : -1;
      const v = pointer && box ? (pointer.y - box.top) / box.height : -1;
      const over = u >= 0 && u <= 1 && v >= 0 && v <= 1;
      if (reduce) {
        light(over ? 0.5 : 0, LAMP.x, LAMP.y);
        lastStep = 0;
        return;
      }

      greetedAt ||= now;
      const greeting = (now - greetedAt) / GREETING;
      if (!pointer && greeting < 1) {
        curMx = curMy = -0.3 + greeting * 1.5;
        curFoil = Math.sin(greeting * Math.PI);
      } else {
        if (over) {
          targetMx = u;
          targetMy = v;
          targetFoil = 1;
        } else if (box) {
          // Beyond the card: the light sits at the edge nearest the pointer and fades with distance.
          const far = Math.hypot(Math.max(0, -u, u - 1) * box.width, Math.max(0, -v, v - 1) * box.height);
          targetMx = clamp(u, 0.05, 0.95);
          targetMy = clamp(v, 0.05, 0.95);
          targetFoil = 0.6 * clamp(1 - far / (box.width * 0.4), 0, 1);
        } else {
          // Tipping a phone turns the card under the lamp. Held still in its new way, it goes dark again.
          const lean = tilt() ?? { x: 0, y: 0 };
          targetMx = LAMP.x + lean.x * 0.6;
          targetMy = LAMP.y + lean.y * 0.6;
          targetFoil = clamp(Math.hypot(lean.x, lean.y) * 2.4 - 0.15, 0, 0.9);
        }
        curMx += (targetMx - curMx) * ease(0.14, frames);
        curMy += (targetMy - curMy) * ease(0.14, frames);
        curFoil += (targetFoil - curFoil) * ease(0.12, frames);
        const atRest =
          Math.abs(targetMx - curMx) < 0.002 && Math.abs(targetMy - curMy) < 0.002 && Math.abs(targetFoil - curFoil) < 0.004;
        if (atRest) {
          curFoil = targetFoil;
          lastStep = 0;
        }
      }
      light(curFoil, curMx, curMy);
      if (!lastStep) return;
    }

    raf = requestAnimationFrame(step);
  };

  // A card that is still flying in is a picture of itself: lighting the real one behind it
  // would only take frames from the flight. The light starts when the card has landed.
  let landedYet = !isLanding();
  const wake = () => {
    if (landedYet && !raf && !destroyed) raf = requestAnimationFrame(step);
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

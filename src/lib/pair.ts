/**
 * Pair page controller:
 * - Notes panel (open/close, outside click, Esc)
 * - Runs the pointer-tracked and ambient foil sweep on the With card, which comes to
 *   rest when nobody is using the page
 */

import { isActive, onActivity, touchActivity } from './activity';
import { isLanding } from './flight';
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

  function setNotes(open: boolean, quiet = false) {
    if (!notesBtn || !notesPanel || open === notesOpen) return;
    notesOpen = open;
    notesBtn.setAttribute('aria-expanded', String(open));
    window.clearTimeout(hideTimer);
    if (open) {
      notesPanel.hidden = false;
      requestAnimationFrame(() => notesPanel.classList.add('is-open'));
      if (!quiet) playTactile(notesBtn, 'panel-open');
    } else {
      notesPanel.classList.remove('is-open');
      hideTimer = window.setTimeout(() => {
        if (!notesOpen) notesPanel.hidden = true;
      }, 190);
      if (!quiet) playTactile(notesBtn, 'panel-close');
    }
  }

  if (notesBtn && notesPanel) {
    on(notesBtn, 'click', () => setNotes(!notesOpen));
    on(document, 'pointerdown', (e) => {
      if (!notesOpen) return;
      const target = e.target as Node | null;
      if (target && !notesPanel.contains(target) && !notesBtn.contains(target)) {
        setNotes(false);
      }
    });
    on(document, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === 'Escape' && notesOpen) {
        ke.preventDefault();
        setNotes(false);
        notesBtn.focus();
      }
    });
  }

  // --- Enhance Without / With cards with foil + grain layers ---
  let activeWithCard: HTMLElement | null = null;
  // Light is written on the foil layers only, so a frame of shimmer does not restyle the demo.
  let layers: HTMLElement[] = [];
  let withCleanup: (() => void) | null = null;
  let hovered = false;
  let targetMx = 0.5;
  let targetMy = 0.5;
  let curMx = 0.5;
  let curMy = 0.5;
  let curFoil = 0.45;
  let targetFoil = 0.45;
  let energy = 0;

  function ensureCardFx() {
    const withCard = stage!.querySelector<HTMLElement>('.pm-with');
    if (!withCard) return;

    if (withCard !== activeWithCard) {
      if (withCleanup) {
        withCleanup();
        withCleanup = null;
      }
      activeWithCard = withCard;
      layers = Array.from(withCard.querySelectorAll<HTMLElement>('.pm-foil-base, .pm-foil-tex, .pm-foil-glare'));

      const onMove = (e: Event) => {
        const pe = e as PointerEvent;
        const r = withCard.getBoundingClientRect();
        if (!r.width || !r.height) return;
        hovered = true;
        targetMx = clamp((pe.clientX - r.left) / r.width, 0, 1);
        targetMy = clamp((pe.clientY - r.top) / r.height, 0, 1);
        targetFoil = 1;
      };
      const onLeave = () => {
        hovered = false;
        targetMx = 0.5;
        targetMy = 0.5;
        targetFoil = 0.45;
      };
      // A finger moves the light as well: it has no hover, so lifting it is the leave.
      const moves = ['pointermove', 'pointerdown'] as const;
      const leaves = ['pointerleave', 'pointerup', 'pointercancel'] as const;
      const onEnd = (e: Event) => {
        if (e.type === 'pointerleave' || (e as PointerEvent).pointerType === 'touch') onLeave();
      };
      for (const name of moves) withCard.addEventListener(name, onMove, { passive: true });
      for (const name of leaves) withCard.addEventListener(name, onEnd, { passive: true });
      withCleanup = () => {
        for (const name of moves) withCard.removeEventListener(name, onMove);
        for (const name of leaves) withCard.removeEventListener(name, onEnd);
      };
    }
  }

  ensureCardFx();

  // --- Ambient and pointer-tracked foil on the With card ---
  let raf = 0;
  let destroyed = false;

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    if (!activeWithCard || !activeWithCard.isConnected) ensureCardFx();
    const card = activeWithCard;
    if (card && card.isConnected) {
      if (reduce) {
        for (const layer of layers) {
          layer.style.setProperty('--foil', '0.5');
          layer.style.setProperty('--px', '50%');
          layer.style.setProperty('--py', '50%');
          layer.style.setProperty('--mx', '50%');
          layer.style.setProperty('--my', '50%');
        }
        return;
      }

      if (document.visibilityState === 'visible') {
        const live = hovered || isActive(now);
        const lean = hovered ? null : tilt();
        if (lean) {
          targetMx = 0.5 + lean.x * 0.45;
          targetMy = 0.5 + lean.y * 0.45;
          targetFoil = 0.8;
        }
        energy += ((live ? 1 : 0) - energy) * (live ? 0.08 : 0.03);
        curMx += (targetMx - curMx) * 0.14;
        curMy += (targetMy - curMy) * 0.14;
        curFoil += (targetFoil - curFoil) * 0.12;

        const idle = (Math.sin(now / 1700) * 16 + Math.sin(now / 610) * 4) * energy;
        const px = clamp(50 + (curMx - 0.5) * 64 + (hovered ? idle * 0.25 : idle), 4, 96);
        const py = clamp(50 + (curMy - 0.5) * 60 + (hovered ? idle * 0.15 : idle * 0.6), 4, 96);

        for (const layer of layers) {
          layer.style.setProperty('--foil', curFoil.toFixed(3));
          layer.style.setProperty('--px', `${px.toFixed(1)}%`);
          layer.style.setProperty('--py', `${py.toFixed(1)}%`);
          layer.style.setProperty('--mx', `${(curMx * 100).toFixed(1)}%`);
          layer.style.setProperty('--my', `${(curMy * 100).toFixed(1)}%`);
        }

        const atRest =
          !live &&
          energy < 0.004 &&
          Math.abs(targetMx - curMx) < 0.002 &&
          Math.abs(targetMy - curMy) < 0.002 &&
          Math.abs(targetFoil - curFoil) < 0.004;
        if (atRest) return;
      }
    }

    raf = requestAnimationFrame(step);
  };

  const wake = () => {
    if (!raf && !destroyed && !reduce) raf = requestAnimationFrame(step);
  };
  const stopWaking = onActivity(wake);
  const stopTilt = onTilt(touchActivity);
  touchActivity();

  const onRmChange = (e: MediaQueryListEvent) => {
    reduce = e.matches;
    if (!reduce && !raf) raf = requestAnimationFrame(step);
  };
  rmQuery.addEventListener('change', onRmChange);

  // Arrival: a card that flew in lands first, then its foil catches the light.
  if (!reduce) {
    const landing = isLanding();
    if (landing) {
      window.setTimeout(() => {
        if (!destroyed && activeWithCard?.isConnected) playTactile(activeWithCard, 'card-thuck', 0.8);
      }, 400);
    }
    window.setTimeout(
      () => {
        if (!destroyed && activeWithCard?.isConnected) {
          playTactile(activeWithCard, 'card-shimmer', 0.85);
        }
      },
      landing ? 520 : 160,
    );
  }

  activeCleanup = () => {
    destroyed = true;
    stopWaking();
    stopTilt();
    if (raf) cancelAnimationFrame(raf);
    window.clearTimeout(hideTimer);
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

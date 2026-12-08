/**
 * Pair page controller:
 * - Notes panel (open/close, outside click, Esc)
 * - Adds foil layers to the With card and matte grain to the Without card
 *   (re-applied if island hydration replaces them)
 * - Runs the pointer-tracked and ambient foil sweep on the With card, which comes to
 *   rest when nobody is using the page
 */

import { isActive, onActivity, touchActivity } from './activity';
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

  const mat = document.querySelector<HTMLElement>('.pm-mat');
  const finish = mat?.dataset.finish || 'diamond';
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
    const withoutCard = stage!.querySelector<HTMLElement>('.pm-without');
    if (withoutCard && !withoutCard.querySelector('.pm-card-grain')) {
      const grain = document.createElement('i');
      grain.className = 'pm-card-grain';
      grain.setAttribute('aria-hidden', 'true');
      withoutCard.prepend(grain);
    }

    const withCard = stage!.querySelector<HTMLElement>('.pm-with');
    if (!withCard) return;

    if (withCard.dataset.finish !== finish) {
      withCard.dataset.finish = finish;
    }

    if (!withCard.querySelector('.pm-foil-base')) {
      const frag = document.createDocumentFragment();
      for (const cls of ['pm-card-line', 'pm-foil-base', 'pm-foil-tex', 'pm-foil-glare']) {
        const el = document.createElement('i');
        el.className = cls;
        el.setAttribute('aria-hidden', 'true');
        frag.append(el);
      }
      withCard.prepend(frag);
    }

    if (withCard !== activeWithCard) {
      if (withCleanup) {
        withCleanup();
        withCleanup = null;
      }
      activeWithCard = withCard;

      const onMove = (e: Event) => {
        const pe = e as PointerEvent;
        if (pe.pointerType === 'touch') return;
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
      withCard.addEventListener('pointermove', onMove, { passive: true });
      withCard.addEventListener('pointerleave', onLeave);
      withCleanup = () => {
        withCard.removeEventListener('pointermove', onMove);
        withCard.removeEventListener('pointerleave', onLeave);
      };
    }
  }

  ensureCardFx();

  // Re-apply if Svelte island hydration replaces or trims non-Svelte children/attributes
  const mo = new MutationObserver(() => ensureCardFx());
  mo.observe(stage, { childList: true, subtree: true });

  // --- Ambient and pointer-tracked foil on the With card ---
  let raf = 0;
  let destroyed = false;

  const step = (now: number) => {
    raf = 0;
    if (destroyed) return;
    if (!activeWithCard || !activeWithCard.isConnected || activeWithCard.dataset.finish !== finish || !activeWithCard.querySelector('.pm-foil-base')) {
      ensureCardFx();
    }
    const card = activeWithCard;
    if (card && card.isConnected) {
      if (reduce) {
        card.style.setProperty('--foil', '0.5');
        card.style.setProperty('--px', '50%');
        card.style.setProperty('--py', '50%');
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
        return;
      }

      if (document.visibilityState === 'visible') {
        const live = hovered || isActive(now);
        energy += ((live ? 1 : 0) - energy) * (live ? 0.08 : 0.03);
        curMx += (targetMx - curMx) * 0.14;
        curMy += (targetMy - curMy) * 0.14;
        curFoil += (targetFoil - curFoil) * 0.12;

        const idle = (Math.sin(now / 1700) * 16 + Math.sin(now / 610) * 4) * energy;
        const px = clamp(50 + (curMx - 0.5) * 64 + (hovered ? idle * 0.25 : idle), 4, 96);
        const py = clamp(50 + (curMy - 0.5) * 60 + (hovered ? idle * 0.15 : idle * 0.6), 4, 96);

        card.style.setProperty('--foil', curFoil.toFixed(3));
        card.style.setProperty('--px', `${px.toFixed(1)}%`);
        card.style.setProperty('--py', `${py.toFixed(1)}%`);
        card.style.setProperty('--mx', `${(curMx * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(curMy * 100).toFixed(1)}%`);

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
  touchActivity();

  const onRmChange = (e: MediaQueryListEvent) => {
    reduce = e.matches;
    if (!reduce && !raf) raf = requestAnimationFrame(step);
  };
  rmQuery.addEventListener('change', onRmChange);

  // Soft landing shimmer if audio is already primed
  if (!reduce) {
    window.setTimeout(() => {
      if (!destroyed && activeWithCard?.isConnected) {
        playTactile(activeWithCard, 'card-shimmer', 0.85);
      }
    }, 160);
  }

  activeCleanup = () => {
    destroyed = true;
    stopWaking();
    if (raf) cancelAnimationFrame(raf);
    window.clearTimeout(hideTimer);
    mo.disconnect();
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

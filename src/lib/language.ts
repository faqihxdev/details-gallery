/**
 * Design language page controller:
 * - Sample controls (pills, segmented switch, toggles, tray slider)
 * - Card colour picker that re-tints the whole page
 * - Curve playback and voice previews
 * - Pointer-tracked and ambient foil on the sample cards, at rest when the page is not in use
 */

import { onActivity, touchActivity } from './activity';
import { playTactile, type Voice } from './tactile-audio';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

interface FoilCard {
  el: HTMLElement;
  layers: HTMLElement[];
  visible: boolean;
  mx: number;
  my: number;
  foil: number;
  targetMx: number;
  targetMy: number;
  targetFoil: number;
}

const REST_FOIL = 0.45;
/** The room's light on a sample card that no pointer is over: high and to the left. */
const REST = { x: 0.32, y: 0.14 };

let cleanup: (() => void) | null = null;

export function mountLanguage(): void {
  unmountLanguage();

  const root = document.querySelector<HTMLElement>('[data-dl]');
  if (!root) return;

  const mat = document.querySelector<HTMLElement>('.pm-mat');
  const controller = new AbortController();
  const { signal } = controller;

  root.addEventListener(
    'click',
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const voice = target.closest<HTMLElement>('[data-dl-voice]');
      if (voice) {
        playTactile(voice, voice.dataset.dlVoice as Voice);
        return;
      }

      const hue = target.closest<HTMLElement>('[data-dl-hue]');
      if (hue && mat) {
        for (const stop of ['c', 'hi', 'lo', 'k'] as const) {
          const value = hue.dataset[stop] ?? '';
          mat.style.setProperty(`--card-${stop}`, value);
          const label = root.querySelector(`[data-dl-stop="${stop}"]`);
          if (label) label.textContent = value;
        }
        root.querySelectorAll('[data-dl-hue]').forEach((btn) => {
          btn.setAttribute('aria-pressed', String(btn === hue));
        });
        playTactile(hue, 'card-flick');
        return;
      }

      const picked = target.closest<HTMLButtonElement>('[data-dl-pick] button');
      if (picked) {
        const group = picked.closest<HTMLElement>('[data-dl-pick]')!;
        const buttons = Array.from(group.querySelectorAll('button'));
        buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn === picked)));
        if (group.dataset.on) group.dataset.on = String(buttons.indexOf(picked) + 1);
        playTactile(picked, 'select');
        return;
      }

      const toggle = target.closest<HTMLElement>('[data-dl-toggle]');
      if (toggle) {
        const attr = toggle.dataset.dlToggle!;
        toggle.setAttribute(attr, String(toggle.getAttribute(attr) !== 'true'));
        return;
      }

      const play = target.closest<HTMLElement>('[data-dl-play]');
      if (play) {
        const eases = root.querySelector<HTMLElement>('[data-dl-eases]');
        eases?.classList.toggle('is-on');
        playTactile(play, 'press');
      }
    },
    { signal },
  );

  root.addEventListener(
    'input',
    (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || !input.matches('[data-dl-range]')) return;
      const min = Number(input.min);
      const max = Number(input.max);
      const value = Number(input.value);
      const text = `${value / 100}×`;
      input.style.setProperty('--p', String((value - min) / (max - min)));
      input.setAttribute('aria-valuetext', `${text} speed`);
      const output = input.parentElement?.querySelector('output');
      if (output) output.textContent = text;
    },
    { signal },
  );

  // --- Foil on the sample cards ---
  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards: FoilCard[] = Array.from(
    root.querySelectorAll<HTMLElement>('[data-dl-foil]'),
    (el) => ({
      el,
      layers: Array.from(el.querySelectorAll<HTMLElement>('.pm-foil-base, .pm-foil-tex, .pm-foil-glare, .pm-art-sheen, .pm-art-glint')),
      visible: false,
      mx: REST.x,
      my: REST.y,
      foil: REST_FOIL,
      targetMx: REST.x,
      targetMy: REST.y,
      targetFoil: REST_FOIL,
    }),
  );

  // The sample cards lie still, so the pointer is a lamp over them, not a hand that tilts them.
  for (const card of cards) {
    card.el.dataset.light = 'lamp';
    card.el.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        const rect = card.el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        card.targetMx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        card.targetMy = clamp((e.clientY - rect.top) / rect.height, 0, 1);
        card.targetFoil = 1;
      },
      { passive: true, signal },
    );
    card.el.addEventListener(
      'pointerleave',
      () => {
        card.targetMx = REST.x;
        card.targetMy = REST.y;
        card.targetFoil = REST_FOIL;
      },
      { signal },
    );
  }

  const paint = (card: FoilCard, px: number, py: number) => {
    for (const layer of card.layers) {
      const style = layer.style;
      style.setProperty('--foil', card.foil.toFixed(3));
      style.setProperty('--px', `${px.toFixed(1)}%`);
      style.setProperty('--py', `${py.toFixed(1)}%`);
      style.setProperty('--tx', `${px.toFixed(1)}%`);
      style.setProperty('--ty', `${py.toFixed(1)}%`);
      style.setProperty('--mx', `${(card.mx * 100).toFixed(1)}%`);
      style.setProperty('--my', `${(card.my * 100).toFixed(1)}%`);
    }
  };

  let raf = 0;
  const step = () => {
    raf = 0;
    if (rmQuery.matches) {
      for (const card of cards) {
        card.foil = 0.5;
        card.mx = REST.x;
        card.my = REST.y;
        paint(card, 50 + (REST.x - 0.5) * 64, 50 + (REST.y - 0.5) * 60);
      }
      return;
    }
    let moving = false;
    if (document.visibilityState === 'visible') {
      for (const card of cards) {
        if (!card.visible) continue;
        card.mx += (card.targetMx - card.mx) * 0.14;
        card.my += (card.targetMy - card.my) * 0.14;
        card.foil += (card.targetFoil - card.foil) * 0.12;
        if (
          Math.abs(card.targetFoil - card.foil) > 0.004 ||
          Math.abs(card.targetMx - card.mx) > 0.002 ||
          Math.abs(card.targetMy - card.my) > 0.002
        ) {
          moving = true;
        }
        paint(card, clamp(50 + (card.mx - 0.5) * 64, 4, 96), clamp(50 + (card.my - 0.5) * 60, 4, 96));
      }
    }
    if (moving && cards.some((card) => card.visible)) raf = requestAnimationFrame(step);
  };

  const wake = () => {
    if (!raf && cards.length > 0) raf = requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const card = cards.find((item) => item.el === entry.target);
        if (card) card.visible = entry.isIntersecting;
      }
      wake();
    },
    { rootMargin: '80px 0px' },
  );
  cards.forEach((card) => observer.observe(card.el));

  rmQuery.addEventListener('change', wake, { signal });
  const stopWaking = onActivity(wake);
  touchActivity();
  document.addEventListener('visibilitychange', wake, { signal });

  cleanup = () => {
    controller.abort();
    stopWaking();
    observer.disconnect();
    if (raf) cancelAnimationFrame(raf);
    mat?.style.removeProperty('--card-c');
    mat?.style.removeProperty('--card-hi');
    mat?.style.removeProperty('--card-lo');
    mat?.style.removeProperty('--card-k');
  };
}

export function unmountLanguage(): void {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
}

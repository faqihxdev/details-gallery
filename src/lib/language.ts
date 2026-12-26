/**
 * Design language page controller:
 * - Sample controls (pills, segmented switch, toggles, tray slider)
 * - A field that tries any colour against the rules for a card's colour, and tints the page
 *   with it while it keeps them
 * - Curve playback and voice previews
 * - Foil on the sample cards, lit by a lamp at the pointer
 */

import { colourChecks, nearestCard, paletteOf, tooAlike } from '../cards/card-theme';
import { isHex } from '../cards/colour';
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

      const picked = target.closest<HTMLButtonElement>('[data-dl-pick] button');
      if (picked) {
        const group = picked.closest<HTMLElement>('[data-dl-pick]')!;
        const buttons = Array.from(group.querySelectorAll('button'));
        buttons.forEach((btn) => {
          const on = btn === picked;
          btn.setAttribute('aria-pressed', String(on));
          btn.tabIndex = on ? 0 : -1;
        });
        if (group.dataset.on) group.dataset.on = String(buttons.indexOf(picked) + 1);
        return;
      }

      const toggle = target.closest<HTMLElement>('[data-dl-toggle]');
      if (toggle) {
        const attr = toggle.dataset.dlToggle!;
        const next = toggle.getAttribute(attr) !== 'true';
        toggle.setAttribute(attr, String(next));
        if (attr === 'aria-expanded') playTactile(toggle, next ? 'sheet' : 'tidy');
        return;
      }

      const play = target.closest<HTMLElement>('[data-dl-play]');
      if (play) {
        const eases = root.querySelector<HTMLElement>('[data-dl-eases]');
        eases?.classList.toggle('is-on');
      }
    },
    { signal },
  );

  for (const group of Array.from(root.querySelectorAll<HTMLElement>('[data-dl-pick]'))) {
    const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button'));
    const active = buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0];
    buttons.forEach((b) => (b.tabIndex = b === active ? 0 : -1));
    group.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const at = buttons.indexOf(e.target as HTMLButtonElement);
        if (at < 0) return;
        let to = -1;
        if (e.key === 'ArrowRight') to = (at + 1) % buttons.length;
        else if (e.key === 'ArrowLeft') to = (at - 1 + buttons.length) % buttons.length;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = buttons.length - 1;
        if (to < 0) return;
        e.preventDefault();
        buttons.forEach((b, idx) => (b.tabIndex = idx === to ? 0 : -1));
        buttons[to].focus();
      },
      { signal },
    );
  }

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

  // --- Trying a colour for a card ---
  const tried = root.querySelector<HTMLElement>('[data-dl-tried]');
  const tryBox = root.querySelector<HTMLElement>('[data-dl-try]');
  const hexInput = root.querySelector<HTMLInputElement>('[data-dl-hex]');
  const swatch = root.querySelector<HTMLInputElement>('[data-dl-swatch]');
  const verdict = root.querySelector<HTMLElement>('[data-dl-verdict]');
  const checkList = root.querySelector<HTMLElement>('[data-dl-checks]');
  if (tried && tryBox && hexInput && swatch && verdict && checkList) {
    let deck: { name: string; colour: string }[] = [];
    try {
      deck = JSON.parse(tryBox.dataset.deck ?? '[]');
    } catch {
      deck = [];
    }

    const say = (text: string) => {
      if (verdict.textContent !== text) verdict.textContent = text;
    };

    const rule = (text: string, ok: boolean) => {
      const li = document.createElement('li');
      li.dataset.ok = String(ok);
      const state = document.createElement('span');
      state.className = 'vh';
      state.textContent = ok ? ': kept' : ': broken';
      li.append(text, state);
      return li;
    };

    const tryColour = (raw: string) => {
      const value = raw.trim().replace(/^#?/, '#').toLowerCase();
      tried.classList.toggle('is-unreadable', !isHex(value));
      if (!isHex(value)) {
        say('Type six hex digits, like #3a7bd5.');
        return;
      }
      if (swatch.value !== value) swatch.value = value;

      const palette = paletteOf(value);
      for (const stop of ['c', 'hi', 'lo', 'k'] as const) {
        tried.style.setProperty(`--${stop}`, palette[stop]);
        const label = root.querySelector(`[data-dl-stop="${stop}"]`);
        if (label) label.textContent = palette[stop];
      }

      const checks = colourChecks(value).filter((check) => check.listed);
      const own = deck.find((card) => card.colour.toLowerCase() === value);
      const others = deck.filter((card) => card !== own);
      const near = nearestCard(value, others);
      const alike = near !== null && tooAlike(value, near.card.colour);
      checkList.replaceChildren(
        ...checks.map((check) => rule(check.rule, check.ok)),
        rule(alike && near ? `Unlike every other card’s colour: too close to ${near.card.name}` : 'Unlike every other card’s colour', !alike),
      );

      const broken = checks.filter((check) => !check.ok).length;
      if (broken) {
        say(`Won’t do for a card: it breaks ${broken === 1 ? 'a rule' : `${broken} rules`}.`);
        return;
      }
      if (mat) {
        for (const stop of ['c', 'hi', 'lo', 'k'] as const) mat.style.setProperty(`--card-${stop}`, palette[stop]);
      }
      if (own) say(`The colour of ${own.name}.`);
      else if (alike && near) say(`Readable, but too close to ${near.card.name} to tell the two cards apart.`);
      else say('Fits. The page is wearing it.');
    };

    hexInput.addEventListener('input', () => tryColour(hexInput.value), { signal });
    swatch.addEventListener(
      'input',
      () => {
        hexInput.value = swatch.value;
        tryColour(swatch.value);
      },
      { signal },
    );
  }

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

<script lang="ts">
  import { tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { DRIFT, MESSAGES, TOOLS, type Tool } from './mail';

  interface Props {
    layout: 'mixed' | 'apart';
    hurried: boolean;
    showGap?: boolean;
  }

  interface Point {
    x: number;
    y: number;
  }

  let { layout, hurried, showGap = false }: Props = $props();

  const uid = $props.id();
  const isApart = $derived(layout === 'apart');
  const order = $derived<Tool[]>(isApart ? ['archive', 'snooze', 'delete'] : ['archive', 'delete', 'snooze']);

  let handled = $state(0);
  let presses = $state(0);
  let slips = $state(0);
  let lost = $state(0);
  let wentTo = $state<Tool>('archive');
  let mark = $state<{ id: number; aim: Point; land: Point; bad: boolean } | null>(null);
  let result = $state('');
  let spoken = $state('');
  let tone = $state<'hit' | 'miss' | null>(null);
  let gap = $state(0);
  let touch: (Point & { at: number }) | null = null;

  const message = $derived(MESSAGES[handled % MESSAGES.length]);

  $effect(() => {
    if (!hurried) mark = null;
  });

  function leave(_node: Element, { to }: { to: Tool }) {
    return {
      duration: prefersReducedMotion.current ? 0 : 140,
      easing: cubicOut,
      css: (_t: number, u: number) => {
        const move = to === 'delete' ? `scale(${1 - u * 0.1})` : `translateX(${(to === 'archive' ? -28 : 28) * u}px)`;
        return `z-index:1;background:var(--ui-surface);opacity:${1 - u};transform:${move}`;
      },
    };
  }

  function arrive(_node: Element) {
    return {
      delay: prefersReducedMotion.current ? 0 : 100,
      duration: prefersReducedMotion.current ? 0 : 140,
      easing: cubicOut,
      css: (t: number) => `opacity:${t}`,
    };
  }

  function dip(button: Element) {
    if (prefersReducedMotion.current) return;
    button.animate([{}, { transform: 'scale(0.92)', offset: 0.3 }, {}], { duration: 260, easing: 'ease-out' });
  }

  async function say(text: string) {
    spoken = '';
    await tick();
    spoken = text;
  }

  function outcome(aim: Tool, on: Tool | undefined, subject: string): string {
    const slip = `Aimed at ${TOOLS[aim].label}, landed on`;
    if (!on) return `${slip} nothing. “${subject}” is still open.`;
    if (on === aim) {
      if (on === 'delete') return `Deleted “${subject}”.`;
      return on === 'archive' ? `Archived “${subject}”.` : `Snoozed “${subject}” until tomorrow.`;
    }
    const end = { archive: 'was archived', snooze: 'comes back tomorrow', delete: 'is gone' }[on];
    return `${slip} ${TOOLS[on].label}. “${subject}” ${end}.`;
  }

  function press(e: MouseEvent, aim: Tool) {
    const button = e.currentTarget as HTMLButtonElement;
    const bar = button.parentElement as HTMLElement;
    const buttons = [...bar.querySelectorAll('button')];

    let from: Point = { x: e.clientX, y: e.clientY };
    if (e.detail === 0) {
      // A key has no place on the screen, so it counts as a press on the middle of the button.
      const box = button.getBoundingClientRect();
      from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    } else if (touch && e.timeStamp - touch.at < 1000) {
      // Phones move a tap onto the nearest control before the click. This is where the finger was.
      from = touch;
    }

    const [dx, dy] = hurried ? DRIFT[presses % DRIFT.length] : [0, 0];
    const to: Point = { x: from.x + dx, y: from.y + dy };
    const at = hurried
      ? buttons.findIndex((other) => {
          const box = other.getBoundingClientRect();
          return to.x >= box.left && to.x <= box.right && to.y >= box.top && to.y <= box.bottom;
        })
      : order.indexOf(aim);
    const on = at < 0 ? undefined : order[at];

    const { subject } = message;
    const slipped = on !== aim;
    const costly = slipped && on === 'delete';
    presses += 1;
    if (slipped) slips += 1;
    if (costly) lost += 1;
    if (hurried) {
      const origin = bar.getBoundingClientRect();
      const local = ({ x, y }: Point): Point => ({ x: x - origin.left, y: y - origin.top });
      mark = { id: presses, aim: local(from), land: local(to), bad: costly };
      if (on) dip(buttons[at]);
    }
    if (on) {
      wentTo = on;
      handled += 1;
    }

    result = isApart && slipped && !costly
      ? on
        ? `Slipped onto ${TOOLS[on].label}, not Delete. Nothing lost.`
        : 'Slipped into the gap, not Delete. Nothing lost.'
      : outcome(aim, on, subject);
    if (costly) tone = 'miss';
    else tone = isApart && slipped ? 'hit' : slipped ? null : 'hit';
    if (slipped) playTactile(bar, 'miss');
    void say(on ? `${result} Now open: “${message.subject}”, from ${message.from}.` : result);
  }

  /** The space between Delete and the everyday button nearest to it. The buttons move when the bar is resized, so the last marks go. */
  function measureGap(bar: HTMLElement) {
    const observer = new ResizeObserver(() => {
      const [, near, far] = bar.querySelectorAll('button');
      gap = Math.round(far.offsetLeft - near.offsetLeft - near.offsetWidth);
      mark = null;
    });
    observer.observe(bar);
    return { destroy: () => observer.disconnect() };
  }
</script>

<div class="stack">
  {#key handled}
    <article class="message" aria-label="Open message" in:arrive out:leave={{ to: wentTo }}>
      <div class="head">
        <span class="face" aria-hidden="true">{message.initials}</span>
        <span class="from">{message.from}</span>
        <span class="time">{message.time}</span>
      </div>
      <p class="subject">{message.subject}</p>
      <p class="body">{message.body}</p>
    </article>
  {/key}
</div>

<div
  class="bar ui-well"
  class:is-hurried={hurried}
  role="group"
  aria-label="Message actions"
  aria-describedby={hurried ? `${uid}-aim` : undefined}
  use:measureGap
>
  {#each order as tool (tool)}
    {#if isApart && tool === 'delete'}
      <span class="gap" class:is-shown={showGap} aria-hidden="true">
        <span class="gap-size">{gap} px</span>
      </span>
      <span class="rule" aria-hidden="true"></span>
    {/if}
    <button
      type="button"
      class="ui-btn tool"
      class:is-danger={isApart && tool === 'delete'}
      onpointerdown={(e) => (touch = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null)}
      onclick={(e) => press(e, tool)}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d={TOOLS[tool].path} /></svg>
      {TOOLS[tool].label}
    </button>
  {/each}

  {#if mark}
    {#key mark.id}
      <svg class="marks" class:is-bad={mark.bad} aria-hidden="true">
        <line x1={mark.aim.x} y1={-12} x2={mark.land.x} y2={-12} />
        <circle class="aimed" cx={mark.aim.x} cy={-12} r="4.5" />
        <circle class="landed" cx={mark.land.x} cy={-12} r="5.5" />
      </svg>
    {/key}
  {/if}
</div>
{#if hurried}
  <p class="vh" id={`${uid}-aim`}>Hurried aim is on: a press can land beside the button you chose.</p>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Slips <span class="ui-count">{slips}</span></span>
  <span class="ui-stat">
    Deleted by mistake
    <span class="ui-count" class:is-ok={isApart && presses > 0 && lost === 0} class:is-error={lost > 0}>{lost}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tone === 'hit'} class:is-miss={tone === 'miss'} aria-hidden={result ? 'true' : undefined}>
  {result || 'Press Archive a few times, as if clearing your mail in a hurry.'}
</p>
<p class="vh" aria-live="polite">{spoken}</p>

<style>
  .stack {
    display: grid;
    flex: 1 1 auto;
  }

  .message {
    grid-area: 1 / 1;
    display: grid;
    align-content: start;
    gap: 6px;
    min-height: 148px;
    padding: 6px 0 18px;
    background: var(--ui-surface);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
    font-size: var(--fs-small);
  }

  .face {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .from {
    font-weight: 600;
  }

  .time {
    margin-left: auto;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
  }

  .subject {
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: var(--tracking-tight);
  }

  .body {
    color: var(--ui-muted);
    text-wrap: pretty;
  }

  .bar {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 8px;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .tool {
    flex: none;
    flex-direction: column;
    gap: 3px;
    width: 54px;
    height: 54px;
    padding: 0;
    border-radius: 8px;
    font-size: var(--fs-micro);
    letter-spacing: 0;
    line-height: 1.2;
  }

  .tool svg {
    width: 20px;
    height: 20px;
    stroke-width: 1.5;
  }

  .is-danger {
    box-shadow: inset 0 0 0 1.5px var(--ui-error);
    color: var(--ui-error);
  }

  :global(.pm-window) .is-danger:focus-visible {
    outline: 2px solid transparent;
    outline-offset: 2px;
    box-shadow:
      inset 0 0 0 2px var(--ui-focus),
      0 0 0 3px var(--ui-focus-halo);
  }

  @media (hover: hover) and (pointer: fine) {
    .is-danger:hover {
      background: color-mix(in srgb, var(--ui-error) 8%, var(--ui-surface));
      box-shadow: inset 0 0 0 1.5px var(--ui-error);
    }
  }

  /* In a hurry the button that dips is the one the press landed on. */
  .is-hurried .tool:active {
    transform: none;
  }

  .gap {
    position: relative;
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
    min-width: 0;
    align-self: stretch;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  .gap.is-shown {
    opacity: 1;
  }

  .gap::before {
    content: '';
    position: absolute;
    top: 50%;
    right: 4px;
    left: 4px;
    border-top: 1.5px dashed var(--ui-accent-vivid);
  }

  .gap-size {
    position: relative;
    padding: 2px;
    background: var(--ui-sunken);
    color: var(--ui-accent-ink);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: 500;
    white-space: nowrap;
  }

  .rule {
    align-self: stretch;
    width: 1px;
    margin: 6px 8px 6px 0;
    background: color-mix(in srgb, var(--ui-ink) 26%, transparent);
  }

  .marks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    color: var(--ui-ink);
    pointer-events: none;
    animation: apart-mark 140ms ease;
  }

  .marks.is-bad {
    color: var(--ui-error);
  }

  .marks line {
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-dasharray: 3 3;
  }

  .marks circle {
    stroke-width: 2;
  }

  .aimed {
    fill: var(--ui-surface);
    stroke: currentColor;
  }

  .landed {
    fill: currentColor;
    stroke: var(--ui-surface);
  }

  @keyframes apart-mark {
    from {
      opacity: 0;
    }
  }

  @media (forced-colors: active) {
    .is-danger {
      border: 2px solid ButtonText;
    }

    .rule {
      border-left: 1px solid CanvasText;
    }
  }
</style>

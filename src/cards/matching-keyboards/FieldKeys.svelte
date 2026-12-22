<script lang="ts">
  import { PAGES, isPage, type Key, type Page } from './keyboard';

  interface Props {
    page: Page;
    /** The key last pressed, lit for a moment. */
    lit: string;
    first: boolean;
    last: boolean;
    /** The visitor's own phone keyboard is typing, so the drawn one steps aside. */
    aside: boolean;
    onkey: (key: string) => void;
    onreturn: () => void;
  }

  let { page, lit, first, last, aside, onkey, onreturn }: Props = $props();

  const pad = $derived(page === 'decimal' || page.startsWith('phone'));

  const icons = {
    back: 'M5.6 3.5h7.4v9H5.6L1.8 8Z M7.6 6.2l3.4 3.6M11 6.2 7.6 9.8',
    shift: 'M8 2.5 2.8 8.2h3v5.3h4.4V8.2h3Z',
  };

  const labelOf = (key: Key) => (key.id === 'next' && last ? 'done' : (key.label ?? key.id));

  /** Keeps focus in the field, so a drawn key types the way a phone's key does. */
  const hold = (e: MouseEvent) => {
    if (!aside) e.preventDefault();
  };

  function type(e: MouseEvent) {
    if (aside) return onreturn();
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key;
    if (key) onkey(key);
  }
</script>

<!-- The drawn keys repeat what the fields take from a real keyboard, so they are a picture for the pointer. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="keys" class:is-pad={pad} class:is-aside={aside} aria-hidden="true" onmousedown={hold} onclick={type}>
  <div class="bar">
    <span class="step" class:is-off={first} data-key={first ? undefined : 'up'}>
      <svg viewBox="0 0 16 16"><path d="M3.5 10 8 5.5l4.5 4.5" /></svg>
    </span>
    <span class="step" class:is-off={last} data-key={last ? undefined : 'down'}>
      <svg viewBox="0 0 16 16"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
    </span>
  </div>
  {#each PAGES[page] as row, r (r)}
    <div class="row" class:is-inset={row.length < 10 && row.length > 7}>
      {#each row as key (key.id)}
        <span
          class="key"
          class:is-dim={key.dim}
          class:is-idle={key.idle}
          class:is-word={(key.label?.length ?? 0) > 1}
          class:is-switch={isPage(key.id)}
          class:is-lit={lit === key.id}
          style:flex-grow={key.grow}
          data-key={key.idle ? undefined : key.id}
        >
          {#if key.icon}
            <svg viewBox="0 0 16 16"><path d={icons[key.icon]} /></svg>
          {:else}
            {labelOf(key)}
            {#if key.sub}<small>{key.sub}</small>{/if}
          {/if}
        </span>
      {/each}
    </div>
  {/each}
  {#if aside}
    <p class="own">Your phone’s keyboard types here.<br />Tap to use the drawn one.</p>
  {/if}
</div>

<style>
  .keys {
    position: relative;
    display: grid;
    gap: 5px;
    padding: 0 5px 7px;
    background: var(--ui-sunken);
    border-top: 1px solid var(--ui-line);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .bar {
    display: flex;
    height: 30px;
  }

  .step {
    display: grid;
    place-items: center;
    width: 44px;
    color: var(--ui-accent);
    cursor: pointer;
  }

  .step.is-off {
    color: var(--ui-line);
    cursor: default;
  }

  .row {
    display: flex;
    gap: 4px;
  }

  .row.is-inset {
    padding: 0 4.5%;
  }

  .row.is-inset:has(.is-dim) {
    padding: 0;
  }

  .key {
    flex: 1 1 0;
    min-width: 0;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-radius: 6px;
    background: var(--ui-surface);
    box-shadow:
      0 1px 0 var(--ui-line),
      inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font-size: 0.875rem;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color var(--t-quick) var(--ease-settle),
      transform var(--t-spring) var(--ease-spring);
  }

  .is-pad .key {
    font-size: 1.125rem;
    font-weight: 500;
  }

  .key small {
    width: 0;
    color: var(--ui-muted);
    font-size: 0.625rem;
    font-weight: 600;
    letter-spacing: 0.06em;
  }

  .key.is-dim {
    background: color-mix(in srgb, var(--ui-ink) 13%, var(--ui-surface));
  }

  .key.is-word {
    color: var(--ui-ink);
    font-size: var(--fs-label);
    font-weight: 500;
  }

  .key.is-idle {
    color: var(--ui-muted);
    cursor: default;
  }

  .key:not(.is-idle):active,
  .key.is-lit {
    background: var(--ui-accent-strong);
    transform: translateY(1px);
    transition-duration: var(--t-press);
  }

  /* A switch of keyboard is the tap the detail saves, so it lights up harder than a character. */
  .key.is-switch.is-lit {
    background: var(--ui-ink);
    color: var(--ui-surface);
  }

  svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .is-aside .bar,
  .is-aside .row {
    visibility: hidden;
  }

  .own {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .key,
    .key:not(.is-idle):active,
    .key.is-lit {
      transform: none;
      transition: none;
    }
  }
</style>

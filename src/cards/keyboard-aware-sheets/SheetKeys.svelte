<script lang="ts">
  import { ROWS } from './sheet';

  interface Props {
    open: boolean;
    /** The key last pressed, lit for a moment. */
    lit: string;
    onkey: (key: string) => void;
  }

  let { open, lit, onkey }: Props = $props();

  /** Keeps focus in the field, so a drawn key types the way a phone's key does. */
  const hold = (e: MouseEvent) => e.preventDefault();

  function type(e: MouseEvent) {
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key;
    if (key) onkey(key);
  }
</script>

<!-- The drawn keys repeat what the field takes from a real keyboard, so they are a picture for the pointer. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="ks-keys" class:is-open={open} aria-hidden="true" onmousedown={hold} onclick={type}>
  <div class="ks-bar"></div>
  {#each ROWS as row, r (row)}
    <div class="ks-row" class:is-inset={r === 1}>
      {#if r === 2}
        <span class="ks-key ks-wide ks-dim ks-idle">
          <svg viewBox="0 0 16 16"><path d="M8 2.5 2.8 8.2h3v5.3h4.4V8.2h3Z" /></svg>
        </span>
      {/if}
      {#each row as letter (letter)}
        <span class="ks-key" class:is-lit={lit === letter} data-key={letter}>{letter}</span>
      {/each}
      {#if r === 2}
        <span class="ks-key ks-wide ks-dim" class:is-lit={lit === 'back'} data-key="back">
          <svg viewBox="0 0 16 16"><path d="M5.6 3.5h7.4v9H5.6L1.8 8Z M7.6 6.2l3.4 3.6M11 6.2 7.6 9.8" /></svg>
        </span>
      {/if}
    </div>
  {/each}
  <div class="ks-row">
    <span class="ks-key ks-wide ks-dim" class:is-lit={lit === 'hide'} data-key="hide">
      <svg viewBox="0 0 16 16"><path d="M4 6.5 8 10.5l4-4" /></svg>
    </span>
    <span class="ks-key ks-space" class:is-lit={lit === ' '} data-key=" ">space</span>
    <span class="ks-key ks-wide ks-dim" class:is-lit={lit === 'return'} data-key="return">
      <svg viewBox="0 0 16 16"><path d="M13 3.5v4.5H3.5M6.5 5 3.5 8l3 3" /></svg>
    </span>
  </div>
</div>

<style>
  .ks-keys {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 4;
    display: grid;
    align-content: start;
    gap: calc(var(--u) * 6);
    height: calc(var(--u) * 150);
    padding: calc(var(--u) * 4) calc(var(--u) * 4) 0;
    background: #e4e8ed;
    box-shadow: 0 -1px 0 var(--ui-line);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
    translate: 0 100%;
    visibility: hidden;
    transition:
      translate var(--ks-move) var(--ks-ease),
      visibility 0s linear var(--ks-move);
  }

  .ks-keys.is-open {
    translate: 0 0;
    visibility: visible;
    transition:
      translate var(--ks-move) var(--ks-ease),
      visibility 0s;
  }

  .ks-bar {
    height: calc(var(--u) * 14);
  }

  .ks-row {
    display: flex;
    justify-content: center;
    gap: calc(var(--u) * 3);
  }

  .ks-row.is-inset {
    padding: 0 4.5%;
  }

  .ks-key {
    flex: 1 1 0;
    min-width: 0;
    height: calc(var(--u) * 22);
    display: grid;
    place-items: center;
    border-radius: calc(var(--u) * 4);
    background: var(--ui-surface);
    box-shadow: 0 1px 0 rgba(23, 25, 28, 0.18);
    color: var(--ui-ink);
    font-size: calc(var(--u) * 10.5);
    line-height: 1;
    cursor: pointer;
    transition:
      background-color var(--t-quick) var(--ease-settle),
      transform var(--t-spring) var(--ease-spring);
  }

  .ks-wide {
    flex-grow: 1.45;
  }

  .ks-dim {
    background: #c9d0d8;
  }

  .ks-space {
    flex-grow: 5;
    color: var(--ui-muted);
    font-size: calc(var(--u) * 8.5);
  }

  .ks-idle {
    cursor: default;
  }

  .ks-key:not(.ks-idle):active,
  .ks-key.is-lit {
    background: var(--ui-accent-strong);
    transform: translateY(1px);
    transition-duration: var(--t-press);
  }

  .ks-key svg {
    width: calc(var(--u) * 12);
    height: calc(var(--u) * 12);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  @media (prefers-reduced-motion: reduce) {
    .ks-key,
    .ks-key:active,
    .ks-key.is-lit {
      transform: none;
      transition: none;
    }
  }
</style>

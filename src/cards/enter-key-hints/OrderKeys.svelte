<script lang="ts">
  import { KEY_ROWS, SYMBOLS, type Face, type Look } from './order';

  interface Props {
    face: Face;
    look: Look;
    /** The key last pressed, lit for a moment. */
    lit: string;
    /** Done put the keyboard away, until a field opens it again. */
    closed: boolean;
    /** The visitor's own phone keyboard is typing, so the drawn one steps aside. */
    aside: boolean;
    onkey: (key: string) => void;
    onreturn: () => void;
  }

  let { face, look, lit, closed, aside, onkey, onreturn }: Props = $props();

  /** Keeps focus in the field, so a drawn key types the way a phone's key does. */
  const hold = (e: MouseEvent) => {
    if (!aside) e.preventDefault();
  };

  function type(e: MouseEvent) {
    if (aside || closed) return onreturn();
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key;
    if (key) onkey(key);
  }
</script>

<!-- The drawn keys repeat what the fields take from a real keyboard, so they are a picture for the pointer. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="keys" class:is-away={closed || aside} aria-hidden="true" onmousedown={hold} onclick={type}>
  <div class="board">
    {#each KEY_ROWS as row, r (row)}
      <div class="row" class:is-inset={r === 1}>
        {#if r === 2}
          <span class="key is-dim is-idle">
            <svg viewBox="0 0 16 16"><path d="M8 2.5 2.8 8.2h3v5.3h4.4V8.2h3Z" /></svg>
          </span>
        {/if}
        {#each row as letter (letter)}
          <span class="key" class:is-lit={lit === letter} data-key={letter}>{letter}</span>
        {/each}
        {#if r === 2}
          <span class="key is-dim" class:is-lit={lit === 'back'} data-key="back">
            <svg viewBox="0 0 16 16"><path d="M5.6 3.5h7.4v9H5.6L1.8 8Z M7.6 6.2l3.4 3.6M11 6.2 7.6 9.8" /></svg>
          </span>
        {/if}
      </div>
    {/each}
    <div class="row is-last">
      <span class="key is-dim is-idle is-word">123</span>
      <span class="key is-space is-word" class:is-lit={lit === ' '} data-key=" ">space</span>
      <span class="key is-enter" class:is-lit={lit === 'enter'} data-key="enter">
        {#key `${face}-${look}`}
          <span class="face">
            {#if look === 'words'}
              {face}
            {:else}
              <svg viewBox="0 0 16 16"><path d={SYMBOLS[face]} /></svg>
            {/if}
          </span>
        {/key}
      </span>
    </div>
  </div>
  {#if aside}
    <p class="away">Your phone’s keyboard types here.<br />Tap to use the drawn one.</p>
  {:else if closed}
    <p class="away">Keyboard closed.<br />Choose a field to open it again.</p>
  {/if}
</div>

<style>
  .keys {
    position: relative;
    overflow: hidden;
    background: var(--ui-sunken);
    border-top: 1px solid var(--ui-line);
    border-radius: 0 0 var(--r-well) var(--r-well);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .board {
    display: grid;
    gap: 4px;
    padding: 5px 5px 6px;
    transition:
      transform var(--t-settle) var(--ease-settle),
      visibility var(--t-settle);
  }

  .is-away .board {
    visibility: hidden;
    transform: translateY(100%);
  }

  .row {
    display: flex;
    gap: 4px;
  }

  .row.is-inset {
    padding: 0 4.5%;
  }

  .key {
    flex: 1 1 0;
    min-width: 0;
    height: 27px;
    display: grid;
    place-items: center;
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

  .is-last .key {
    height: 36px;
  }

  .key.is-dim {
    flex-grow: 1.45;
    background: color-mix(in srgb, var(--ui-ink) 13%, var(--ui-surface));
  }

  .key.is-word {
    font-size: var(--fs-label);
    font-weight: 500;
  }

  .key.is-idle {
    color: var(--ui-muted);
    cursor: default;
  }

  .key.is-space {
    flex-grow: 4.2;
    color: var(--ui-muted);
  }

  .key.is-enter {
    flex-grow: 2.6;
    background: var(--ui-accent);
    box-shadow: none;
    color: #fff;
    font-size: var(--fs-body);
    font-weight: 600;
  }

  .key:not(.is-idle, .is-enter):active,
  .key.is-lit:not(.is-enter) {
    background: var(--ui-accent-strong);
  }

  .key:not(.is-idle):active,
  .key.is-lit {
    transform: translateY(1px);
    transition-duration: var(--t-press);
  }

  .key.is-enter:active,
  .key.is-enter.is-lit {
    filter: brightness(0.82);
  }

  .face {
    display: grid;
    place-items: center;
    animation: face-in var(--t-settle) var(--ease-pop);
  }

  @keyframes face-in {
    from {
      transform: scale(0.7);
    }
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

  .face svg {
    width: 20px;
    height: 20px;
    stroke-width: 1.7;
  }

  .away {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .board,
    .is-away .board,
    .key,
    .key:not(.is-idle):active,
    .key.is-lit {
      transform: none;
      transition: none;
    }

    .face {
      animation: none;
    }
  }
</style>

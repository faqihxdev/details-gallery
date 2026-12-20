<script lang="ts">
  import { ROWS } from './keyboard';

  interface Props {
    /** The next letter will be a capital. */
    shift: boolean;
    /** The words in the bar above the keys: what was typed, then the keyboard's guesses. */
    typed: string;
    guesses: string[];
    /** The guess the next space or Go puts in place of the word, if any. */
    picks: boolean;
    /** The key last pressed, lit for a moment. */
    lit: string;
    onkey: (key: string) => void;
  }

  let { shift, typed, guesses, picks, lit, onkey }: Props = $props();

  /** Keeps focus where it is, so a drawn key types into the field the way a phone's key does. */
  const hold = (e: MouseEvent) => {
    if ((e.target as Element).closest('[data-key]')) e.preventDefault();
  };

  function type(e: MouseEvent) {
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key;
    if (key) onkey(key);
  }
</script>

<!-- The drawn keys repeat what the field takes from a real keyboard, so they are a picture for the pointer. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="keys" aria-hidden="true" onmousedown={hold} onclick={type}>
  <div class="bar">
    {#if guesses.length}
      <span class="slot">“{typed}”</span>
      <span class="slot" class:is-pick={picks}>{guesses[0]}</span>
      <span class="slot">{guesses[1] ?? ''}</span>
    {:else}
      <span class="slot"></span>
      <span class="slot">{typed}</span>
      <span class="slot"></span>
    {/if}
  </div>
  {#each ROWS as row, r (row)}
    <div class="row" class:is-inset={r === 1}>
      {#if r === 2}
        <span class="key wide" class:is-on={shift} class:is-lit={lit === 'shift'} data-key="shift">
          <svg viewBox="0 0 16 16"><path d="M8 2.5 2.8 8.2h3v5.3h4.4V8.2h3Z" /></svg>
        </span>
      {/if}
      {#each row as letter (letter)}
        <span class="key" class:is-lit={lit === letter} data-key={letter}>
          {shift ? letter.toUpperCase() : letter}
        </span>
      {/each}
      {#if r === 2}
        <span class="key wide" class:is-lit={lit === 'back'} data-key="back">
          <svg viewBox="0 0 16 16"><path d="M5.6 3.5h7.4v9H5.6L1.8 8Z M7.6 6.2l3.4 3.6M11 6.2 7.6 9.8" /></svg>
        </span>
      {/if}
    </div>
  {/each}
  <div class="row">
    <span class="key wide" class:is-lit={lit === '@'} data-key="@">@</span>
    <span class="key space" class:is-lit={lit === ' '} data-key=" ">space</span>
    <span class="key wide" class:is-lit={lit === '.'} data-key=".">.</span>
    <span class="key go" class:is-lit={lit === 'go'} data-key="go">go</span>
  </div>
</div>

<style>
  .keys {
    display: grid;
    gap: 5px;
    padding: 4px 5px 6px;
    border-radius: var(--r-well);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .bar {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    height: 26px;
    align-items: center;
    font-size: var(--fs-small);
    color: var(--ui-ink);
  }

  .slot {
    height: 100%;
    min-width: 0;
    overflow: hidden;
    padding: 0 4px;
    text-align: center;
    white-space: nowrap;
    text-overflow: ellipsis;
    line-height: 26px;
  }

  .slot + .slot {
    box-shadow: -1px 0 0 var(--ui-line);
  }

  .slot.is-pick {
    border-radius: 8px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-weight: 700;
  }

  .slot.is-pick + .slot {
    box-shadow: none;
  }

  .row {
    display: flex;
    justify-content: center;
    gap: 4px;
  }

  .row.is-inset {
    padding: 0 4.5%;
  }

  .key {
    flex: 1 1 0;
    min-width: 0;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 6px;
    background: var(--ui-surface);
    box-shadow: 0 1px 0 var(--ui-line), inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font-size: 0.875rem;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color var(--t-quick) var(--ease-settle),
      transform var(--t-spring) var(--ease-spring);
  }

  .key.wide {
    flex-grow: 1.45;
  }

  .key.space {
    flex-grow: 4.6;
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .key.go {
    flex-grow: 1.9;
    background: var(--ui-accent);
    box-shadow: none;
    color: #fff;
    font-size: var(--fs-label);
    font-weight: 600;
  }

  .key.is-on {
    background: var(--ui-ink);
    color: var(--ui-surface);
    box-shadow: none;
  }

  .key:active,
  .key.is-lit {
    background: var(--ui-accent-strong);
    transform: translateY(1px);
    transition-duration: var(--t-press);
  }

  .key.go.is-lit {
    filter: brightness(0.9);
  }

  .key svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  @media (prefers-reduced-motion: reduce) {
    .key,
    .key:active,
    .key.is-lit {
      transform: none;
      transition: none;
    }
  }
</style>

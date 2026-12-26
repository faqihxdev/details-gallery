<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { FILES, GOAL, count, endOf, shortened, type FileItem, type Mode } from './files';

  interface Props {
    /** end: an ellipsis cuts the end of a name. middle: the end stays, and the ellipsis goes before it. */
    mode: Mode;
    /** The panel's width, from 0, its narrowest, to 1, all of the window. */
    width: number;
    /** The same in pixels, measured. */
    px?: number;
    showEnd?: boolean;
  }

  interface Outcome {
    text: string;
    tone?: 'hit' | 'miss';
  }

  let { mode, width, px = $bindable(0), showEnd = false }: Props = $props();

  const middle = $derived(mode === 'middle');
  const id = $derived(`mt-${mode}`);

  let listEl: HTMLUListElement | undefined = $state();
  /** Which names are too long for their row. */
  let cut = $state<boolean[]>(FILES.map(() => false));
  /** Each name as it reads on screen. */
  let shown = $state<string[]>(FILES.map(({ name }) => name));
  let measured = $state(false);
  let attached = $state<string | null>(null);
  let outcome = $state<Outcome | null>(null);
  let said = $state('');

  const alike = (text: string) => shown.filter((other) => other === text).length;
  const cutCount = $derived(cut.filter(Boolean).length);
  const sameCount = $derived(shown.filter((text) => alike(text) > 1).length);

  async function fit() {
    if (!listEl) return;
    const texts = [...listEl.querySelectorAll<HTMLElement>('.text')];
    // Both widths are rounded to whole pixels, so a tie can hide a name that is a fraction too long.
    cut = texts.map((el) => el.scrollWidth >= (el.parentElement?.clientWidth ?? 0));
    await tick();
    shown = FILES.map(({ name }, i) =>
      cut[i] ? shortened(name, texts[i].clientWidth, texts[i]) + (middle ? endOf(name) : '') : name,
    );
    measured = true;
  }

  $effect(() => {
    if (!listEl) return;
    const watch = new ResizeObserver(() => void fit());
    watch.observe(listEl);
    void document.fonts.ready.then(fit);
    return () => watch.disconnect();
  });

  function outcomeOf(file: FileItem): Outcome {
    const others = alike(shown[FILES.indexOf(file)]) - 1;
    const guess =
      others > 0
        ? ` ${count(others)[0].toUpperCase()}${count(others).slice(1)} ${others === 1 ? 'other reads' : 'others read'} the same`
        : '';
    if (file === GOAL) {
      return guess
        ? { text: `Attached ${file.said}, by luck.${guess}.` }
        : { text: `Attached ${file.said}. No other name here reads the same.`, tone: 'hit' };
    }
    const what = file.isLease ? `${file.said}, not the signed lease` : `${file.said}, not the lease`;
    return { text: `Attached ${what}.${guess ? `${guess}.` : ''}`, tone: 'miss' };
  }

  async function attach(file: FileItem) {
    attached = file.name;
    outcome = outcomeOf(file);
    if (listEl) playTactile(listEl, outcome.tone === 'miss' ? 'miss' : 'select', 0.5);
    said = '';
    await tick();
    said = outcome.text;
  }

  /** What the tray reads out after the panels change width. */
  export async function reading(): Promise<string> {
    await fit();
    return sameCount ? `${count(sameCount)} names read the same.` : 'every name reads differently.';
  }

  export function reset() {
    attached = null;
    outcome = null;
    said = '';
  }
</script>

<div class="stage">
  <div class="panel ui-well" style:--mt-width={width} bind:offsetWidth={px}>
    <h2 class="title" id={`${id}-title`}>Harbour Street 14</h2>
    <ul class="list" aria-labelledby={`${id}-title`} bind:this={listEl}>
      {#each FILES as file, i (file.name)}
        <li class="row" class:is-attached={attached === file.name}>
          <svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
            {#if file.name.endsWith('.png')}
              <path d="M2.75 3.25h10.5v9.5H2.75ZM3 11l3-3 2.5 2.5L10.25 9 13 11.5M10.5 6h.01" />
            {:else}
              <path d="M9 2.25H4.25v11.5h7.5V5ZM9 2.25V5h2.75M6.25 8h3.5M6.25 10.5h3.5" />
            {/if}
          </svg>
          <span
            class="name"
            class:is-cut={middle && cut[i]}
            class:show-end={showEnd}
            dir="auto"
            title={file.name}
            data-end={endOf(file.name)}
          ><span class="text">{file.name}</span></span>
          <button
            type="button"
            class="ui-btn ui-btn-icon attach"
            aria-label={`Attach ${file.name}`}
            aria-pressed={attached === file.name}
            onclick={() => attach(file)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={attached === file.name ? 'M3.5 8.5 6.7 11.5 12.5 5' : 'M8 3.5v9M3.5 8h9'} />
            </svg>
          </button>
        </li>
      {/each}
    </ul>
  </div>
</div>

<p class="ui-stats">
  <span class="ui-stat">Cut <span class="ui-count">{cutCount}</span></span>
  <span class="ui-stat">
    Read the same
    <span class="ui-count" class:is-ok={measured && sameCount === 0} class:is-error={sameCount > 0}>{sameCount}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else}
    Attach the signed lease.
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    flex: 1 0 auto;
  }

  .panel {
    --mt-least: min(232px, 100%);
    width: calc(var(--mt-least) + (100% - var(--mt-least)) * var(--mt-width));
    margin-inline: auto;
    padding: 0 8px 8px;
  }

  .title {
    display: flex;
    align-items: center;
    height: 40px;
    padding: 0 6px;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .list {
    display: grid;
    gap: 3px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 44px;
    padding: 0 6px 0 10px;
    border-radius: 8px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: var(--fs-small);
  }

  .row.is-attached {
    box-shadow: inset 0 0 0 1.5px var(--ui-ink);
  }

  .icon {
    flex: none;
    width: 18px;
    height: 18px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .name {
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    white-space: pre;
  }

  .text {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* The detail. The name above it is still whole, so it is read, copied and found whole. */
  .is-cut::after {
    flex: none;
    margin-inline-start: 1px;
    content: attr(data-end);
    content: attr(data-end) / "";
  }

  .is-cut.show-end::after {
    padding: 0 3px;
    border-radius: 4px;
    background: var(--ui-sunken);
    color: var(--ui-ink);
    font-weight: 600;
  }

  .attach {
    flex: none;
  }

  .attach[aria-pressed='true'] {
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-ink) 35%, transparent);
    color: var(--ui-ink);
  }

  @media (forced-colors: active) {
    .row {
      border: 1px solid CanvasText;
    }

    .row.is-attached {
      border: 2px solid Highlight;
    }
  }
</style>

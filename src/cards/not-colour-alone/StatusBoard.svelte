<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { FIRST_DOWN, SERVICES, restartOutcome, type Mode, type Outcome, type Service } from './services';

  interface Props {
    mode: Mode;
    /** Which services are down when the board starts. */
    down?: readonly Service[];
  }

  let { mode, down: startDown }: Props = $props();

  const shapes = $derived(mode === 'shape');
  const uid = $props.id();

  let down = $state<Service[]>([...(startDown ?? FIRST_DOWN[mode])]);
  let ticked = $state<Service[]>([]);
  let fixed = $state(0);
  let needless = $state(0);
  let outcome = $state<Outcome | null>(null);
  let said = $state('');
  let sayTimer = 0;

  const allUp = $derived(down.length === 0);

  /** Emptied first, so the same words said twice are still read out twice. */
  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function toggle(service: Service, e: Event) {
    const box = e.currentTarget as HTMLInputElement;
    ticked = box.checked ? SERVICES.filter((s) => s === service || ticked.includes(s)) : ticked.filter((s) => s !== service);
    outcome = null;
    playTactile(box, box.checked ? 'check-on' : 'check-off');
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const picked = [...ticked];
    const result = restartOutcome(picked, down);
    outcome = result;
    if (picked.length) {
      fixed += picked.filter((s) => down.includes(s)).length;
      needless += picked.filter((s) => !down.includes(s)).length;
      down = down.filter((s) => !picked.includes(s));
      ticked = [];
    }
    sayNow(result.text);
    const button = e.submitter;
    if (button && result.tone) playTactile(button, result.tone === 'hit' ? 'select' : 'miss', 0.8);
  }

  onMount(() => () => clearTimeout(sayTimer));
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  <p class="nca-title" id={`${uid}-title`}>Services</p>

  <ul class="nca-list ui-well" aria-labelledby={`${uid}-title`}>
    {#each SERVICES as service (service)}
      {@const isDown = down.includes(service)}
      <li class="nca-row" class:is-ticked={ticked.includes(service)}>
        <input
          id={`${uid}-${service}`}
          type="checkbox"
          checked={ticked.includes(service)}
          aria-describedby={shapes ? `${uid}-${service}-state` : undefined}
          onchange={(e) => toggle(service, e)}
        />
        <label class="nca-name" for={`${uid}-${service}`}>{service}</label>
        {#if shapes}
          <span class="nca-state" class:is-down={isDown} id={`${uid}-${service}-state`}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {#if isDown}
                <path d="M8 1.7 14.3 8 8 14.3 1.7 8Z M6.1 6.1l3.8 3.8M9.9 6.1l-3.8 3.8" />
              {:else}
                <path d="M8 1.9a6.1 6.1 0 1 1 0 12.2a6.1 6.1 0 1 1 0-12.2Z M5.4 8.2l1.8 1.8 3.5-3.7" />
              {/if}
            </svg>
            {isDown ? 'Down' : 'Up'}
          </span>
        {:else}
          <span class="nca-dot" class:is-down={isDown} aria-hidden="true"></span>
        {/if}
      </li>
    {/each}
  </ul>

  <div class="nca-foot">
    <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Restart</button>
  </div>
</form>

<p class="ui-stats">
  <span class="ui-stat">Fixed <span class="ui-count">{fixed}</span></span>
  <span class="ui-stat">
    Needless restarts
    <span class="ui-count" class:is-ok={shapes && fixed > 0 && needless === 0} class:is-error={needless > 0}>
      {needless}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else if allUp}
    <span class="ui-hint-pointer">Every service is up. Press Reset both for new outages.</span>
    <span class="ui-hint-touch">Every service is up. Tap Reset both for new outages.</span>
  {:else}
    <span class="ui-hint-pointer">Tick each service that is down, then press Restart.</span>
    <span class="ui-hint-touch">Tick each service that is down, then tap Restart.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--s-3);
    padding: var(--s-3) 0 var(--s-2);
  }

  .nca-foot {
    display: flex;
    justify-content: flex-end;
  }

  .nca-title {
    color: var(--ui-ink);
    font-weight: 700;
    line-height: 1.3;
  }

  .nca-list {
    display: grid;
    padding: var(--s-1);
  }

  .nca-row {
    position: relative;
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--s-3);
    min-height: 44px;
    padding: 0 var(--s-3);
    border-radius: var(--r-control);
    transition: background-color var(--t-quick) ease;
  }

  .nca-row + .nca-row::before {
    content: '';
    position: absolute;
    left: var(--s-3);
    right: var(--s-3);
    top: 0;
    border-top: 1px solid var(--ui-line);
  }

  /* Mixed over white, not the well, so Up in a ticked row keeps 4.5:1. */
  .nca-row.is-ticked {
    background: color-mix(in srgb, var(--ui-accent-vivid) 9%, var(--ui-surface));
  }

  .nca-row.is-ticked::before,
  .nca-row.is-ticked + .nca-row::before {
    border-color: transparent;
  }

  .nca-row input {
    -webkit-appearance: none;
    appearance: none;
    position: relative;
    z-index: 1;
    width: 20px;
    height: 20px;
    margin: 0;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1.5px var(--ui-muted);
    cursor: pointer;
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease;
  }

  .nca-row input::after {
    content: '';
    position: absolute;
    inset: 0;
    background: center / 13px 13px no-repeat
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.3 5.7 10 11 4.4' fill='none' stroke='%23ffffff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    opacity: 0;
  }

  .nca-row input:checked {
    background: var(--ui-accent);
    box-shadow: none;
  }

  .nca-row input:checked::after {
    opacity: 1;
  }

  .nca-name {
    overflow: hidden;
    color: var(--ui-ink);
    font-weight: 500;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  /* The whole row ticks the box, so the target is the row and not the 20 px square. */
  .nca-name::after {
    content: '';
    position: absolute;
    inset: 0;
  }

  .nca-dot {
    width: 10px;
    height: 10px;
    margin-right: var(--s-1);
    border-radius: 50%;
    background: var(--ui-ok);
  }

  .nca-dot.is-down {
    background: var(--ui-error);
  }

  .nca-state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 4.3em;
    color: var(--ui-ok);
    font-size: var(--fs-small);
    font-weight: 600;
    line-height: 1;
  }

  .nca-state.is-down {
    color: var(--ui-error);
  }

  .nca-state svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (forced-colors: active) {
    .nca-row.is-ticked {
      border: 1px solid Highlight;
    }

    .nca-dot {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
</style>

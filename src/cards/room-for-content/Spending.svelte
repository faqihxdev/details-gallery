<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import { EXTRAS, PAYMENTS, TARGET, travelled, type Mode, type Payment } from './payments';

  interface Props {
    mode: Mode;
    showKept?: boolean;
  }

  let { mode, showKept = false }: Props = $props();

  const plain = $derived(mode === 'plain');
  const uid = $props.id();

  let screenEl: HTMLDivElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();

  let extra = $state(0);
  let picked = $state('');
  let fresh = $state('');
  /** The list is one Tab stop: the payment that last held focus, and the arrow keys move from it. */
  let stop = $state(PAYMENTS[0].name);
  /** Which payments are on the screen, name and amount both. Null until measured. */
  let inView = $state<boolean[] | null>(null);
  let outcome = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let said = $state('');

  let lastTop = 0;
  let travel = 0;
  let sayTimer = 0;

  const payments = $derived([...EXTRAS.slice(0, extra).reverse(), ...PAYMENTS]);
  const days = $derived(
    [...new Set(payments.map((p) => p.day))].map((day) => ({ day, items: payments.filter((p) => p.day === day) })),
  );
  const count = $derived(inView?.filter(Boolean).length ?? 0);

  const rows = () => (scrollEl ? [...scrollEl.querySelectorAll<HTMLButtonElement>('.rc-pay')] : []);

  function measure() {
    if (!scrollEl) return;
    const view = scrollEl.getBoundingClientRect();
    inView = rows().map((row) => {
      const [name, amount] = ['.rc-name', '.rc-amount'].map((part) => row.querySelector(part)?.getBoundingClientRect());
      if (!name || !amount) return false;
      return name.top >= view.top - 1 && amount.bottom <= view.bottom + 1 && amount.right <= view.right + 1;
    });
  }

  function onScroll() {
    if (!scrollEl) return;
    travel += Math.abs(scrollEl.scrollTop - lastTop);
    lastTop = scrollEl.scrollTop;
    measure();
  }

  /** Emptied first, so the same words said twice are still read out twice. */
  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function pick(e: MouseEvent, payment: Payment) {
    const screens = travel / (screenEl?.clientHeight || 1);
    travel = 0;
    picked = payment.name;
    fresh = '';
    outcome = {
      text: `Reached ${payment.name} ${travelled(screens)}.`,
      tone: payment.name === TARGET ? (screens <= 1 ? 'hit' : 'miss') : undefined,
    };
    sayNow(outcome.text);
    playTactile(e.currentTarget as Element, 'select', 0.6);
  }

  async function add(e: MouseEvent) {
    const button = e.currentTarget as Element;
    if (extra === EXTRAS.length) {
      outcome = { text: 'Added every sample already. Press Reset both to start again.' };
      sayNow(outcome.text);
      playTactile(button, 'miss', 0.6);
      return;
    }
    const added = EXTRAS[extra];
    extra += 1;
    fresh = added.name;
    stop = added.name;
    picked = '';
    await tick();
    if (scrollEl) scrollEl.scrollTop = 0;
    lastTop = 0;
    travel = 0;
    measure();
    outcome = { text: `Added ${added.name}, ${added.amount}.` };
    sayNow(`${outcome.text} ${count} of ${payments.length} payments in view.`);
    playTactile(button, 'select');
  }

  /** Arrow keys, Home and End move focus along the payments, and the list scrolls to keep up. */
  function onKeydown(e: KeyboardEvent) {
    const items = rows();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (at === -1) return;
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const to = Math.max(0, Math.min(items.length - 1, next));
    items[to].focus({ preventScroll: true });
    // The first payment brings what stands above it back into view as well.
    if (to === 0 && scrollEl) scrollEl.scrollTop = 0;
    else items[to].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  onMount(() => {
    const fit = new ResizeObserver(measure);
    if (scrollEl) fit.observe(scrollEl);
    return () => {
      fit.disconnect();
      clearTimeout(sayTimer);
    };
  });
</script>

{#snippet head()}
  <div class="rc-head">
    <p class="rc-title" id={`${uid}-title`}>Spending</p>
    <button type="button" class="ui-btn ui-btn-primary rc-add" onclick={add}>Add</button>
  </div>
{/snippet}

{#snippet row(payment: Payment)}
  <li class="rc-item">
    <button
      type="button"
      class="rc-pay"
      class:is-picked={picked === payment.name}
      class:is-fresh={fresh === payment.name}
      aria-current={picked === payment.name ? 'true' : undefined}
      tabindex={stop === payment.name ? 0 : -1}
      onfocus={() => (stop = payment.name)}
      onclick={(e) => pick(e, payment)}
    >
      <span class="rc-name">{payment.name}</span>
      <span class="rc-when">{plain ? payment.time : `${payment.day}, ${payment.time}`}</span>
      <span class="rc-amount">{payment.amount}</span>
    </button>
  </li>
{/snippet}

<div class="rc-room">
  <div class="rc-stage" class:is-plain={plain} class:shows-kept={plain && showKept}>
    <div class="rc-phone">
      <div class="rc-screen" bind:this={screenEl}>
        <i class="rc-notch" aria-hidden="true"></i>
        {#if plain}{@render head()}{/if}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="rc-scroll ui-scroll" bind:this={scrollEl} use:scrollFade onscroll={onScroll} onkeydown={onKeydown}>
          {#if plain}
            {#each days as { day, items } (day)}
              <p class="rc-day" id={`${uid}-${day}`}>{day}</p>
              <ul class="rc-list" aria-labelledby={`${uid}-title ${uid}-${day}`}>
                {#each items as payment (payment.name)}{@render row(payment)}{/each}
              </ul>
            {/each}
          {:else}
            {@render head()}
            <ul class="rc-list" aria-labelledby={`${uid}-title`}>
              {#each payments as payment (payment.name)}{@render row(payment)}{/each}
            </ul>
          {/if}
        </div>
      </div>
    </div>

    <div class="rc-side">
      <p class="rc-count" class:is-ready={inView}>
        <span class="rc-number">{count}</span>
        of {payments.length} in view
      </p>
      <div class="rc-strip" aria-hidden="true">
        {#each payments as payment, i (payment.name)}
          <i class:is-in={inView?.[i]}></i>
        {/each}
      </div>
      {#if plain}
        <ul class="rc-key" aria-hidden={!showKept}>
          <li><i class="rc-key-gap" aria-hidden="true"></i>Day gap</li>
          <li><i class="rc-key-row" aria-hidden="true"></i>44&nbsp;px row</li>
        </ul>
      {/if}
    </div>
  </div>
</div>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else}
    <span class="ui-hint-pointer">Scroll to {TARGET} and press it.</span>
    <span class="ui-hint-touch">Scroll to {TARGET} and tap it.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .rc-room {
    flex: 1 1 auto;
    display: flex;
    container-type: inline-size;
  }

  .rc-stage {
    flex: 1 1 auto;
    display: flex;
    justify-content: center;
    gap: var(--s-4);
    min-width: 0;
  }

  @media (max-width: 440px) {
    .rc-stage {
      gap: 10px;
    }
  }

  .is-plain {
    --rc-mark: color-mix(in srgb, var(--ui-accent) 65%, var(--ui-surface));
  }

  .rc-phone {
    flex: 0 1 236px;
    min-width: 0;
    min-height: 364px;
    padding: 5px;
    border-radius: 26px;
    background: #1f2429;
  }

  .rc-screen {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    padding-top: 16px;
    overflow: hidden;
    border-radius: 21px;
    background: var(--ui-surface);
    isolation: isolate;
    container-type: inline-size;
  }

  .rc-notch {
    position: absolute;
    left: 50%;
    top: 5px;
    width: 52px;
    height: 9px;
    translate: -50% 0;
    border-radius: 999px;
    background: #1f2429;
  }

  .rc-scroll {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .rc-title {
    font-weight: 700;
    letter-spacing: var(--tracking-tight);
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .rc-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rc-pay {
    position: relative;
    display: grid;
    width: 100%;
    border: 0;
    background: var(--ui-surface);
    color: var(--ui-ink);
    font-size: var(--fs-small);
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  .rc-pay:focus-visible {
    outline-offset: -2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .rc-pay:hover {
      background: var(--ui-sunken);
    }
  }

  .rc-pay:active {
    background: var(--ui-sunken);
    transition-duration: var(--t-press);
  }

  .rc-pay.is-picked,
  .rc-pay.is-fresh {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
  }

  .rc-name {
    font-weight: 600;
  }

  .rc-when {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .rc-amount {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  /* Without: a tall title, a button on a line of its own, and a box around each payment. */
  .rc-stage:not(.is-plain) {
    .rc-head {
      display: grid;
      gap: var(--s-4);
      padding: 20px var(--s-3);
    }

    .rc-title {
      font-size: 1.75rem;
    }

    .rc-list {
      display: grid;
      gap: var(--s-4);
      padding: 0 var(--s-3) var(--s-4);
    }

    .rc-pay {
      gap: var(--s-2);
      padding: 20px;
      border-radius: var(--r-control);
      box-shadow: inset 0 0 0 1px var(--ui-line);
    }
  }

  /* With: one bar, and plain rows grouped by day. */
  .is-plain {
    .rc-scroll {
      padding-bottom: 16px;
    }

    .rc-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      flex: none;
      gap: var(--s-2);
      min-height: 44px;
      padding: 0 var(--s-2) 0 14px;
      border-bottom: 1px solid var(--ui-line);
    }

    .rc-title {
      font-size: 1.0625rem;
    }

    /* Drawn 32 px tall in a 44 px bar, and pressable over all of it. */
    .rc-add {
      min-height: 32px;
      padding: 0 14px;
      font-size: var(--fs-small);
    }

    .rc-add::before {
      content: '';
      position: absolute;
      inset: -6px 0;
    }

    .rc-day {
      padding: 6px 14px 0;
      color: var(--ui-muted);
      font-size: var(--fs-micro);
      font-weight: 600;
      line-height: 1.5;
    }

    .rc-list + .rc-day {
      position: relative;
      padding-top: 14px;
    }

    .rc-pay {
      grid-template-columns: auto 1fr auto;
      align-items: baseline;
      align-content: center;
      gap: 0 var(--s-2);
      min-height: 44px;
      padding: 0 14px;
    }

    .rc-when {
      white-space: nowrap;
    }

    /* Where the text is large for the phone, the time goes under the name, then the amount under both. */
    @container (max-width: 13.6em) {
      .rc-pay {
        grid-template-columns: 1fr auto;
        padding-block: var(--s-1);
      }

      .rc-when {
        grid-area: 2 / 1;
      }
    }

    @container (max-width: 10em) {
      .rc-pay {
        grid-template-columns: 1fr;
      }
    }
  }

  .rc-side {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    width: 5rem;
    padding-top: var(--s-2);
  }

  .rc-count {
    visibility: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
    line-height: 1.3;
  }

  .rc-count.is-ready {
    visibility: visible;
  }

  .rc-number {
    display: block;
    color: var(--ui-accent);
    font-family: var(--font-mono);
    font-size: 2.75rem;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .rc-strip {
    display: grid;
    gap: 4px;
    width: 36px;
    margin-top: var(--s-3);
  }

  .rc-strip i {
    height: 8px;
    border-radius: 999px;
    background: var(--ui-line);
    transition: background-color var(--t-quick) ease;
  }

  .rc-strip i.is-in {
    background: var(--ui-accent-vivid);
  }

  .rc-key {
    display: grid;
    gap: var(--s-2);
    margin: auto 0 0;
    padding: 0 0 var(--s-2);
    list-style: none;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.25;
    visibility: hidden;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  .shows-kept .rc-key {
    visibility: visible;
    opacity: 1;
  }

  .rc-key li {
    display: flex;
    gap: 6px;
  }

  .rc-key i {
    flex: none;
    width: 10px;
    height: 10px;
    margin-top: 2px;
    border-radius: 3px;
  }

  .rc-key-gap {
    border: 1px dashed var(--ui-accent);
    background: var(--ui-accent-soft);
  }

  .rc-key .rc-key-row {
    width: 3px;
    height: 14px;
    margin: 0 3.5px;
    border-radius: 999px;
    background: var(--rc-mark);
  }

  /* Too narrow for the count beside the phone, it goes underneath. */
  @container (max-width: 17em) {
    .rc-stage {
      flex-direction: column;
      align-items: center;
    }

    .rc-phone {
      flex: 1 0 auto;
      width: min(100%, 236px);
    }

    .rc-side {
      gap: var(--s-3);
      width: min(100%, 236px);
      padding: 0;
    }

    .rc-strip {
      grid-auto-flow: column;
      width: auto;
      margin: 0;
    }

    .rc-key {
      margin: 0;
      padding: 0;
    }
  }

  /* The space that stays: the gap above a day, and the height of a row. */
  .shows-kept .rc-list + .rc-day::before {
    content: '';
    position: absolute;
    left: 5px;
    right: 5px;
    top: 2px;
    height: 10px;
    border: 1px dashed var(--ui-accent);
    border-radius: 3px;
    background: var(--ui-accent-soft);
  }

  .shows-kept .rc-pay::before {
    content: '';
    position: absolute;
    left: 5px;
    top: 2px;
    bottom: 2px;
    width: 3px;
    border-radius: 999px;
    background: var(--rc-mark);
  }

  @media (prefers-reduced-motion: reduce) {
    .rc-pay,
    .rc-strip i,
    .rc-key {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .rc-phone {
      border: 1px solid CanvasText;
    }

    .rc-stage:not(.is-plain) .rc-pay {
      border: 1px solid ButtonText;
    }

    .rc-pay.is-picked {
      border: 2px solid Highlight;
    }

    .rc-strip i {
      border: 1px solid CanvasText;
    }

    .rc-strip i.is-in {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
    }
  }
</style>

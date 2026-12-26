<script lang="ts">
  import { tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Recipe from './Recipe.svelte';
  import type { Feel } from './recipe';

  let showStrength = $state(true);
  let feel = $state<Feel>('calm');
  let run = $state(0);
  let trayNote = $state('');

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function choose(next: Feel) {
    if (next === feel) return;
    feel = next;
    void announce(
      next === 'lively' ? 'The With controls are lively now, as in a game.' : 'The With controls are calm now, as in a bank.',
    );
  }

  function reset() {
    run += 1;
    void announce('Both recipes reset.');
  }
</script>

<div class="pm-set">
  <Tray {play} label="Both recipes">
    <p class="pm-tray-label" id="tc-feel-label">With feels</p>
    <div class="pm-seg" role="group" aria-labelledby="tc-feel-label" data-on={feel === 'calm' ? '1' : '2'}>
      <button type="button" aria-pressed={feel === 'calm'} onclick={() => choose('calm')}>Calm</button>
      <button type="button" aria-pressed={feel === 'lively'} onclick={() => choose('lively')}>Lively</button>
      <span class="pm-seg-thumb" aria-hidden="true"></span>
    </div>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Recipe mode="plain" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle={prefersReducedMotion.current ? undefined : 'Show strength'} bind:on={showStrength}>
      {#key run}
        <Recipe mode="tactile" {feel} {showStrength} />
      {/key}
    </PairCard>
  </div>
</div>

<script lang="ts">
  import { autoplay, setAutoplay } from '../lib/autoplay.svelte';
</script>

<!-- Turns demos that start by themselves back on. It is drawn at the end of the tray and under the With card, and pair.css shows the one there is room for. -->
{#if autoplay.is}
  <button type="button" class="pm-chip pm-autoplay" aria-pressed={autoplay.is === 'on'} onclick={() => setAutoplay(autoplay.is === 'on' ? 'off' : 'on')}>
    <span>Autoplay</span>
    <span class="pm-led" aria-hidden="true"></span>
  </button>
{/if}

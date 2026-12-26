<script lang="ts">
  import Picture from '../../components/Picture.svelte';
  import { disc, PICTURES, type Drawing } from '../../components/pictures';

  /** The app in front, or null on the home screen. */
  let { app }: { app: string | null } = $props();

  const named = (name: string) => PICTURES.find((picture) => picture.name === name)!;

  const MAP: Drawing = {
    tone: 'day',
    parts: [
      ['far', 'M0 96Q60 78 124 100T240 92V122Q180 130 122 126T0 122Z'],
      ['light', 'M0 44L240 26V37L0 55ZM0 142L240 132V141L0 151ZM52 0H63L80 160H69ZM182 0H193L176 160H165Z'],
      ['near', 'M124 98C110 78 101 68 101 54A23 23 0 1 1 147 54C147 68 138 78 124 98Z'],
      ['light', disc(124, 54, 8)],
    ],
  };
</script>

<div class="screen">
  <Picture picture={named('Snow peak')} />
  <div class="home">
    <p class="clock">9:41</p>
    <p>Sunday</p>
  </div>

  {#if app === 'notes'}
    <div class="app notes">
      <p class="title">Shopping</p>
      <p>Bread, eggs and two lemons.</p>
      <p>Stamps, if the post office is open.</p>
    </div>
  {:else if app === 'photos'}
    <div class="app photos">
      {#each PICTURES.slice(2, 8) as picture (picture.name)}
        <Picture {picture} />
      {/each}
    </div>
  {:else if app === 'maps'}
    <div class="app"><Picture picture={MAP} /></div>
  {:else if app === 'music'}
    <div class="app music">
      <div class="cover"><Picture picture={named('Balloon')} /></div>
      <div class="song">
        <p class="title">Up before the sun</p>
        <p>The Dawn Band</p>
        <span class="progress"><span></span></span>
      </div>
    </div>
  {/if}
</div>

<style>
  .screen {
    position: relative;
    flex: 1 1 0;
    min-height: 144px;
    border-radius: var(--r-well) var(--r-well) 0 0;
    overflow: hidden;
  }

  .screen > :global(svg) {
    position: absolute;
    inset: 0;
  }

  .home {
    position: absolute;
    top: var(--s-3);
    left: var(--s-4);
    font-size: var(--fs-label);
    line-height: 1.3;
  }

  .clock {
    font-size: 2.25rem;
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.03em;
  }

  /* An app rises from the dock over the home screen. */
  .app {
    position: absolute;
    inset: 0;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    border-radius: inherit;
    overflow: hidden;
    animation: app-open var(--t-settle) var(--ease-settle) both;
  }

  .title {
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .notes {
    display: grid;
    align-content: start;
    gap: var(--s-1);
    padding: var(--s-4);
  }

  .photos {
    display: grid;
    grid-template: repeat(2, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));
    gap: 3px;
  }

  .music {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    padding: var(--s-4);
  }

  .cover {
    flex: none;
    height: 100%;
    max-height: 128px;
    aspect-ratio: 1;
    border-radius: var(--r-control);
    overflow: hidden;
  }

  .song {
    flex: 1;
    min-width: 0;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .song .title {
    color: var(--ui-ink);
    font-size: var(--fs-body);
    line-height: 1.3;
  }

  .progress {
    display: block;
    height: 4px;
    margin-top: var(--s-3);
    border-radius: 2px;
    background: var(--ui-line);
  }

  .progress span {
    display: block;
    width: 38%;
    height: 100%;
    border-radius: inherit;
    background: var(--ui-accent-vivid);
  }

  @keyframes app-open {
    from {
      transform: translateY(100%);
    }
  }
</style>

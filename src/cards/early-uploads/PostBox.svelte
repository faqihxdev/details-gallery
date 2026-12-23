<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import Clip from './Clip.svelte';
  import { CAPTION, CLIP, FAIL_AT, NOTICE_MS, REPLY_MS, SHORT_MS, SPAN_MS, TYPE_MS, seconds, type Try } from './upload';

  interface Props {
    /** at-post: the upload starts when Post is pressed. at-pick: it starts when the video is added. */
    mode: 'at-post' | 'at-pick';
    uploadMs: number;
    /** Whether the first try at each video stops part of the way. */
    failFirst: boolean;
    /** Runs when a visitor acts in this window. */
    ontake: () => void;
  }

  let { mode, uploadMs, failFirst, ontake }: Props = $props();

  const early = $derived(mode === 'at-pick');

  let stageEl: HTMLDivElement | undefined = $state();
  let addEl: HTMLButtonElement | undefined = $state();
  let captionEl: HTMLTextAreaElement | undefined = $state();
  let postEl: HTMLButtonElement | undefined = $state();
  let postedEl: HTMLHeadingElement | undefined = $state();

  let stage = $state<'writing' | 'posting' | 'posted'>('writing');
  let upload = $state<'none' | 'running' | 'failed' | 'done'>('none');
  let caption = $state('');
  let tries = $state<Try[]>([]);
  let pickedAt = $state<number | null>(null);
  /** The first press of Post. A second one, after a failure, is still the same wait. */
  let postAt = $state<number | null>(null);
  let postedAt = $state<number | null>(null);
  let now = $state(0);

  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');

  let frame = 0;
  let uploadTimer = 0;
  let postTimer = 0;
  let plays = 0;
  let playing = false;

  const last = $derived(tries.at(-1));
  /** Under reduced motion the clocks and bars move once a second, until the post is up. */
  const clock = $derived(
    prefersReducedMotion.current && pickedAt !== null && stage !== 'posted'
      ? pickedAt + Math.floor((now - pickedAt) / 1000) * 1000
      : now,
  );
  const percent = $derived.by(() => {
    if (!last) return 0;
    const at = upload === 'running' ? clock : last.to;
    return Math.max(0, Math.min(99, Math.round(((at - last.from) / last.full) * 100)));
  });
  const secondsLeft = $derived(last ? Math.max(1, Math.ceil((last.from + last.full - now) / 1000)) : 0);

  const span = $derived(Math.max(SPAN_MS, pickedAt === null ? 0 : (postedAt ?? now) - pickedAt));
  const across = (ms: number) => `${((Math.max(0, ms) / span) * 100).toFixed(2)}%`;
  const writing = $derived(pickedAt === null ? 0 : (postAt ?? clock) - pickedAt);
  /** How far along a try is: the clock while it runs, and its real end once it has one. */
  const reached = (go: Try) => (go === last && upload === 'running' ? Math.max(go.from, Math.min(clock, go.to)) : go.to);
  const sending = $derived(last ? reached(last) - last.from : 0);
  const waited = $derived(postAt === null ? null : Math.max(0, (postedAt ?? clock) - postAt));

  const hint = $derived.by(() => {
    if (pickedAt === null) return 'Press Add a video, write a caption, then press Post.';
    if (stage === 'posting') return upload === 'running' ? 'The post waits for the video.' : 'The video is up. The post is on its way.';
    if (!early) return 'Write a caption, then press Post.';
    if (upload === 'done') return 'The video is up already. Press Post when the caption is done.';
    return 'The video is on its way. Write a caption, then press Post.';
  });

  /** Emptied first, so the same words twice are read out twice. The tray reads out what it plays itself. */
  async function say(text: string) {
    said = '';
    if (playing || !text) return;
    await tick();
    said = text;
  }

  function tell(text: string, tone?: 'hit' | 'miss') {
    note = { text, tone };
    void say(text);
  }

  function run() {
    now = performance.now();
    frame = requestAnimationFrame(run);
  }

  function halt() {
    if (frame) cancelAnimationFrame(frame);
    clearTimeout(uploadTimer);
    clearTimeout(postTimer);
    frame = 0;
  }

  function send() {
    const from = performance.now();
    now = from;
    const fails = failFirst && tries.length === 0;
    const to = from + uploadMs * (fails ? FAIL_AT : 1);
    tries = [...tries, { from, to, full: uploadMs, fails }];
    upload = 'running';
    uploadTimer = window.setTimeout(settle, to - from);
  }

  function settle() {
    if (!last) return;
    now = performance.now();
    if (last.fails) {
      upload = 'failed';
      const stopped = `The upload stopped at ${percent}%.`;
      if (stage === 'posting') {
        stage = 'writing';
        tell(`${stopped} It is not posted, ${seconds(last.to - (postAt ?? last.to))} after you pressed Post.`, 'miss');
      } else {
        tell(`${stopped} You are still writing, so there is time to try again.`);
      }
      if (stageEl) playTactile(stageEl, 'miss', 0.5);
      return;
    }
    upload = 'done';
    if (stage === 'posting') publish(last.to);
    else {
      if (stageEl) playTactile(stageEl, 'tip', 0.5);
      void say(`${CLIP.name} uploaded.`);
    }
  }

  function publish(ready: number) {
    postTimer = window.setTimeout(() => void show(ready + REPLY_MS), ready + REPLY_MS - performance.now());
  }

  function result(wait: number): { text: string; tone?: 'hit' | 'miss' } {
    const tail = `so you waited ${seconds(wait)}.`;
    if (!last || postAt === null) return { text: '' };
    const again = tries.length > 1;
    if (!early) {
      return { text: `The upload only started at Post${again ? ' and had to run again' : ''}, ${tail}`, tone: 'miss' };
    }
    if (last.to <= postAt) {
      const before = `The upload was done ${seconds(postAt - last.to)} before Post`;
      return { text: `${before}${again ? ', second try included' : ''}, ${tail}`, tone: 'hit' };
    }
    if (last.from < postAt) return { text: `The upload started ${seconds(postAt - last.from)} before Post, ${tail}` };
    return { text: `The upload had to run again after Post, ${tail}` };
  }

  async function show(at: number) {
    if (postAt === null) return;
    const held = stageEl?.contains(document.activeElement);
    halt();
    now = at;
    postedAt = at;
    stage = 'posted';
    const { text, tone } = result(at - postAt);
    note = { text, tone };
    if (stageEl) playTactile(stageEl, 'select', 0.7);
    void say(`Posted. ${text}`);
    await tick();
    if (held) postedEl?.focus({ preventScroll: true });
  }

  function add() {
    halt();
    pickedAt = performance.now();
    note = { text: '' };
    if (stageEl) playTactile(stageEl, 'drop', 0.55);
    run();
    if (early) send();
    void say(early ? `Added ${CLIP.name}. It uploads while you write.` : `Added ${CLIP.name}.`);
  }

  async function onAdd() {
    add();
    await tick();
    captionEl?.focus();
  }

  function post() {
    if (stage !== 'writing') return;
    if (pickedAt === null) {
      tell('There is no video yet. Press Add a video first.', 'miss');
      addEl?.focus();
      return;
    }
    const pressed = performance.now();
    now = pressed;
    postAt ??= pressed;
    stage = 'posting';
    note = { text: '' };
    if (upload === 'done') {
      publish(pressed);
      return;
    }
    if (upload !== 'running') send();
    void say(`Posting when the video is up, in about ${secondsLeft} s.`);
  }

  /** The button that had focus goes away, so the focus moves to what comes next. */
  async function onRetry() {
    retry();
    await tick();
    (stage === 'posting' ? postEl : captionEl)?.focus();
  }

  function retry() {
    if (postAt !== null) {
      post();
      return;
    }
    note = { text: '' };
    send();
    void say(`Uploading ${CLIP.name} again.`);
  }

  function clear() {
    halt();
    stage = 'writing';
    upload = 'none';
    tries = [];
    pickedAt = postAt = postedAt = null;
  }

  async function remove() {
    const was = upload;
    const at = percent;
    clear();
    if (was === 'running') tell(`Removed the video. Its upload was cancelled at ${at}%.`);
    else if (was === 'done') tell('Removed the video. The server would delete its copy too.');
    else tell('Removed the video.');
    await tick();
    addEl?.focus();
  }

  async function another() {
    clear();
    caption = '';
    note = { text: '' };
    said = '';
    await tick();
    addEl?.focus();
  }

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /** Leaves the typing to the visitor. An upload under way carries on. */
  export function stop() {
    plays += 1;
    playing = false;
  }

  /** Adds the video, types the caption at a steady pace and presses Post. Null when it was stopped. */
  export async function play(): Promise<string | null> {
    stop();
    const mine = plays;
    playing = true;
    add();
    await pause(500);
    for (const char of CAPTION) {
      if (mine !== plays) return null;
      caption += char;
      if (upload === 'failed' && last && performance.now() - last.to >= NOTICE_MS) retry();
      await pause(TYPE_MS);
    }
    await pause(400);
    if (mine !== plays) return null;
    post();
    while (stage !== 'posted') {
      await pause(200);
      if (mine !== plays) return null;
      if (upload !== 'failed') continue;
      await pause(NOTICE_MS);
      if (mine !== plays) return null;
      if (upload === 'failed') retry();
    }
    playing = false;
    return note.text;
  }

  onDestroy(() => {
    plays += 1;
    halt();
  });
</script>

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  onkeydown={ontake}
  onpointerdowncapture={(e) => e.isTrusted && ontake()}
>
  {#if stage === 'posted'}
    <div class="bar">
      <h2 class="title" tabindex="-1" bind:this={postedEl}>Posted</h2>
      <button type="button" class="ui-btn ui-btn-sm" onclick={another}>Write another</button>
    </div>
    <div class="shown">
      <div class="big"><Clip /></div>
      {#if caption.trim()}<p class="words">{caption}</p>{/if}
    </div>
  {:else}
    <div class="bar">
      <h2 class="title">New post</h2>
    </div>
    {#if pickedAt === null}
      <button type="button" class="add" bind:this={addEl} onclick={onAdd}>
        <span class="thumb is-empty">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6" /></svg>
        </span>
        <span class="file">
          <span class="name">Add a video</span>
          <span class="state">Drawn. Nothing leaves this page.</span>
        </span>
      </button>
    {:else}
      <div class="row" class:is-stopped={upload === 'failed'}>
        <span class="thumb"><Clip /></span>
        <div class="file">
          <span class="name">{CLIP.name}</span>
          <span class="state" class:is-failed={upload === 'failed'}>
            {#if upload === 'none'}
              {CLIP.size}
            {:else if upload === 'running'}
              Uploading, <span class="n">{percent}%</span>
            {:else if upload === 'failed'}
              Stopped at {percent}%
            {:else}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 8.4 6.6 11.6 12.8 5" /></svg>Uploaded
            {/if}
          </span>
          {#if upload === 'running'}
            <span
              class="track"
              role="progressbar"
              aria-label={`Upload of ${CLIP.name}`}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={percent}
            >
              <span class="fill" style:transform={`scaleX(${percent / 100})`}></span>
            </span>
          {/if}
        </div>
        {#if upload === 'failed'}
          <button type="button" class="ui-btn ui-btn-sm retry" onclick={onRetry}>Try again</button>
        {/if}
        <button type="button" class="ui-btn ui-btn-icon remove" aria-label={`Remove ${CLIP.name}`} onclick={remove}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.75 4.75l6.5 6.5M11.25 4.75l-6.5 6.5" /></svg>
        </button>
      </div>
    {/if}

    <textarea
      class="caption"
      aria-label="Caption"
      placeholder="Write a caption"
      autocomplete="off"
      maxlength="300"
      readonly={stage === 'posting'}
      bind:this={captionEl}
      bind:value={caption}
    ></textarea>

    <div class="foot">
      <span class="wait">
        {#if stage === 'posting'}
          {upload === 'running' ? `Posts when the video is up, ${secondsLeft} s left` : 'Sending the post'}
        {/if}
      </span>
      <button
        type="button"
        class="ui-btn ui-btn-sm ui-btn-primary post"
        bind:this={postEl}
        aria-disabled={stage === 'posting' ? 'true' : undefined}
        onclick={post}
      >
        {stage === 'posting' ? 'Posting…' : 'Post'}
      </button>
    </div>
  {/if}
</div>

<!-- The hint says in words what the lanes show. -->
<div class="time" aria-hidden="true">
  <span>Writing</span>
  <span class="lane">
    <span class="seg" style:width={across(writing)}></span>
    {#if pickedAt !== null && postAt !== null}
      {@const place = (postAt - pickedAt) / span}
      <span class="mark" class:is-late={place > 0.8} style:left={across(postAt - pickedAt)}><span>Post</span></span>
    {/if}
  </span>
  <span class="ui-meter-value">{pickedAt === null ? '–' : seconds(writing)}</span>
  <span>Upload</span>
  <span class="lane">
    {#if pickedAt !== null}
      {#each tries as go (go.from)}
        <span
          class="seg is-upload"
          class:is-failed={go.fails && now >= go.to}
          style:left={across(go.from - pickedAt)}
          style:width={across(reached(go) - go.from)}
        ></span>
      {/each}
    {/if}
  </span>
  <span class="ui-meter-value">{last ? seconds(sending) : '–'}</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Wait after Post
    <span
      class="ui-count"
      class:is-ok={stage === 'posted' && waited !== null && waited <= SHORT_MS}
      class:is-error={waited !== null && waited > SHORT_MS && !early}
    >
      {waited === null ? '–' : seconds(waited)}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said && note.text ? 'true' : undefined}>
  <span>{note.text || hint}</span>
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    container-type: inline-size;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 262px;
    overflow: hidden;
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    height: 46px;
    padding: 0 var(--s-1) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .title {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  :global(.pm-window) .title:focus-visible {
    border-radius: 2px;
  }

  .row,
  .add {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    width: calc(100% - 20px);
    height: 64px;
    margin: 10px 10px 0;
    padding: 0 var(--s-2);
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: inherit;
    text-align: left;
  }

  .add {
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) and (pointer: fine) {
    .add:hover {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-ink) 24%, transparent);
    }
  }

  .thumb {
    flex: none;
    width: 68px;
    height: 48px;
    border-radius: var(--r-chip);
    overflow: hidden;
  }

  .thumb.is-empty {
    display: grid;
    place-items: center;
    background: var(--ui-accent-soft);
    color: var(--ui-accent);
  }

  .thumb.is-empty svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  /* In a narrow card the picture makes room for Try again. */
  @container (max-width: 312px) {
    .is-stopped .thumb {
      display: none;
    }
  }

  .file {
    flex: 1 1 0;
    display: grid;
    min-width: 0;
    line-height: 1.3;
  }

  .name {
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .state {
    display: flex;
    align-items: center;
    gap: 5px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .state.is-failed {
    color: var(--ui-error);
  }

  .state svg {
    flex: none;
    width: 13px;
    height: 13px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .n {
    font-variant-numeric: tabular-nums;
  }

  .track {
    height: 4px;
    margin-top: 5px;
    border-radius: var(--r-pill);
    background: var(--ui-line);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--ui-accent);
    transform-origin: left center;
  }

  .remove,
  .retry {
    flex: none;
  }

  .retry {
    padding: 0 10px;
  }

  .caption {
    flex: 1 1 0;
    display: block;
    width: calc(100% - 20px);
    min-height: 66px;
    margin: 10px 10px 0;
    padding: 9px 12px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    line-height: 1.45;
    caret-color: var(--ui-accent);
    resize: none;
    scrollbar-width: none;
  }

  .caption::placeholder {
    color: var(--ui-muted);
    opacity: 1;
  }

  .caption:read-only {
    color: var(--ui-muted);
  }

  :global(.pm-window) .caption:focus-visible {
    outline: none;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 3px var(--ui-accent-soft);
  }

  .foot {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    padding: 8px 10px;
  }

  .wait {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
  }

  .post {
    flex: none;
    min-width: 88px;
    touch-action: manipulation;
  }

  .post[aria-disabled='true'] {
    background: color-mix(in srgb, var(--ui-accent-vivid) 10%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
    cursor: progress;
    filter: none;
  }

  .post[aria-disabled='true']:active {
    transform: none;
  }

  .shown {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-height: 0;
    padding: 10px;
  }

  .big {
    flex: 1 1 0;
    min-height: 100px;
    border-radius: var(--r-control);
    overflow: hidden;
  }

  .words {
    flex: none;
    max-height: 4.35em;
    padding: 0 var(--s-1);
    overflow-y: auto;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .time {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) 3.8em;
    align-items: center;
    gap: 4px 10px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
    line-height: 1.35;
  }

  .time .ui-meter-value {
    text-align: right;
  }

  .lane {
    position: relative;
    height: 6px;
    border-radius: var(--r-pill);
    background: var(--ui-line);
  }

  .seg {
    position: absolute;
    left: 0;
    top: 0;
    height: 100%;
    border-radius: inherit;
    background: color-mix(in srgb, var(--ui-ink) 46%, transparent);
  }

  .seg.is-upload {
    background: var(--ui-accent);
  }

  .seg.is-failed {
    background: var(--ui-error);
  }

  /* Down through both lanes, so the upload is seen to start before it or after it. */
  .mark {
    position: absolute;
    z-index: 1;
    top: -5px;
    width: 2px;
    height: 38px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--ui-ink);
  }

  .mark span {
    position: absolute;
    left: 6px;
    top: 0;
    padding: 0 3px;
    border-radius: 3px;
    background: var(--ui-surface);
    color: var(--ui-ink);
    font-size: var(--fs-micro);
    font-weight: 600;
    line-height: 16px;
  }

  .mark.is-late span {
    right: 6px;
    left: auto;
  }
</style>

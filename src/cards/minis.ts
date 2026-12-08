/**
 * Portrait-proportioned (17.8em x 20.2em) live CSS miniatures tailored for
 * deck card windows. Each inherits the card's --card-c, --card-hi and --card-lo.
 */

const HEART =
  'M12 20.4C6.6 16.6 3.6 13.6 3.6 9.9 3.6 7.4 5.5 5.6 7.9 5.6c1.6 0 3.1.8 4.1 2.2 1-1.4 2.5-2.2 4.1-2.2 2.4 0 4.3 1.8 4.3 4.3 0 3.7-3 6.7-8.4 10.5z';

const M8_BEFORE = [0.9, 1.72, 2.54, 4.35, 5.17, 5.99, 7.6, 8.42, 9.95, 10.77];
const M8_AFTER = [1, 1.86, 2.72, 4.28, 5.14, 6, 7.56, 8.42, 9.28, 10.14];

// Each digit slides from where it was typed to where it belongs. The distances are written
// into the keyframes as plain lengths: a keyframe that reads a custom property cannot run
// off the main thread, and this miniature loops for as long as the deck is on screen.
const FORGIVING_SLIDES = M8_BEFORE.map(
  (a, i) =>
    `@keyframes pm-m8d${i}{0%,46%{transform:none}54%,100%{transform:translateX(${(M8_AFTER[i] - a).toFixed(2)}em)}}`,
).join('');

const FORGIVING_DIGITS =
  `<style>${FORGIVING_SLIDES}</style>` +
  M8_BEFORE.map((a, i) => `<i class="d" style="left:${a}em;animation-name:pm-m8d${i}"></i>`).join('');

export interface MiniSpec {
  cls: string;
  html: string;
}

const MINIS_BY_SLUG: Record<string, MiniSpec> = {
  'safe-triangle': {
    cls: 'm1',
    html: '<div class="sur menu"><i></i><i class="on"></i><i></i><i></i><i></i></div><div class="sur sub"><i></i><i></i><i class="go"></i><i></i></div><div class="tri"></div><div class="cur"></div>',
  },
  'tooltip-warmup': {
    cls: 'm2',
    html: '<div class="sur tb"><i></i><i></i><i></i><i></i><b class="warm"></b></div><span class="tip t1"></span><span class="tip t2"></span><span class="tip t3"></span><div class="cur"></div>',
  },
  'drag-dead-zone': {
    cls: 'm3',
    html: '<i class="sur row r1"></i><i class="sur row r3"></i><div class="gap"></div><i class="sur row r2"></i><div class="dz"></div><div class="cur"></div>',
  },
  'interruptible-motion': {
    cls: 'm4',
    html: '<div class="trk"><i></i><i></i><i></i><div class="sh"></div></div><svg class="vp" viewBox="0 0 100 24" preserveAspectRatio="none"><path class="base" d="M0 12H100"/><path class="curve" d="M0 12H6Q15 -4 24 12Q32 26 40 12Q53 -8 66 12H78Q87 30 96 12H100"/></svg><i class="ph"></i><b class="btn"></b><div class="cur"></div>',
  },
  'generous-hit-targets': {
    cls: 'm5',
    html: '<div class="sur tb"></div><div class="area"></div><i class="ic a"></i><i class="ic b"></i><i class="ic c"></i><i class="on"></i><i class="rip"></i><div class="cur"></div>',
  },
  'undo-over-confirm': {
    cls: 'm6',
    html: '<i class="sur row r1"></i><i class="sur row r2"><b class="bin"></b></i><i class="sur row r3"></i><div class="toast"><i class="tl"></i><b class="undo"></b><u class="cd"></u></div><div class="cur"></div>',
  },
  'optimistic-updates': {
    cls: 'm7',
    html: `<div class="sur post"><i class="av"></i><i class="l1"></i><i class="l2"></i><i class="img"></i><div class="heart"><svg viewBox="0 0 24 24"><path d="${HEART}" fill="none" stroke="#1d2733" stroke-width="1.9" stroke-linejoin="round"/></svg><svg class="fill" viewBox="0 0 24 24"><path d="${HEART}" fill="var(--card-c)" stroke="var(--card-c)" stroke-width="1.9" stroke-linejoin="round"/></svg></div><i class="n0"></i><i class="n1"></i><i class="ring"></i><i class="hide"></i><i class="ok"></i></div><div class="cur"></div>`,
  },
  'forgiving-inputs': {
    cls: 'm8',
    html: `<i class="lab"></i><div class="sur fld"><div class="typed">${FORGIVING_DIGITS}<i class="j j1"></i><i class="j j2"></i><i class="j j3"></i></div><i class="cover"></i><i class="ok"></i><i class="ringfx"></i></div>`,
  },
  'skeleton-screens': {
    cls: 'm9',
    html: '<div class="sur pg"><div class="sk"><i class="av"></i><i class="a"></i><i class="b"></i><i class="im"></i><i class="e"></i><i class="f"></i><u class="shim"></u></div><div class="ct"><i class="av"></i><i class="a"></i><i class="b"></i><i class="im"></i><i class="e"></i><i class="f"></i></div></div>',
  },
};

const FALLBACK_MINI: MiniSpec = {
  cls: 'm-fallback',
  html: '<div class="sur fb"><i class="a"></i><i class="b"></i></div>',
};

export function getMini(slug: string): MiniSpec {
  return MINIS_BY_SLUG[slug] ?? FALLBACK_MINI;
}

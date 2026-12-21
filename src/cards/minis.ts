/**
 * Portrait-proportioned (17.8em x 20.2em) live CSS miniatures tailored for
 * deck card windows. Each inherits the card's --card-c, --card-hi and --card-lo.
 */

const HEART =
  'M12 20.4C6.6 16.6 3.6 13.6 3.6 9.9 3.6 7.4 5.5 5.6 7.9 5.6c1.6 0 3.1.8 4.1 2.2 1-1.4 2.5-2.2 4.1-2.2 2.4 0 4.3 1.8 4.3 4.3 0 3.7-3 6.7-8.4 10.5z';

const M8_BEFORE = [0.9, 1.72, 2.54, 4.35, 5.17, 5.99, 7.6, 8.42, 9.95, 10.77];
const M8_AFTER = [1, 1.86, 2.72, 4.28, 5.14, 6, 7.56, 8.42, 9.28, 10.14];

const FORGIVING_DIGITS = M8_BEFORE.map(
  (a, i) => `<i class="d" style="--a:${a}em;--b:${M8_AFTER[i]}em"></i>`,
).join('');

/** Where each pair's price sits along Slider precision's spaced track, from 0 to 1, as in its shop.ts. */
const M44_AT = [0.046, 0.074, 0.108, 0.151, 0.182, 0.222, 0.262, 0.292, 0.397, 0.551, 0.769, 0.994];
/** The pairs past $100 fade, highest price first, as the thumb passes their dots. */
const m44Out = (i: number): string => (i >= 8 ? ` o${12 - i}` : '');
const M44_DOTS = M44_AT.map((at, i) => `<i class="dot${m44Out(i)}" style="left:${(at * 12.4 + 1.2 - 0.21).toFixed(2)}em"></i>`).join('');
const M44_TILES = M44_AT.map(
  (_, i) => `<i class="tile${m44Out(i)}" style="left:${(1.1 + (i % 4) * 3.15).toFixed(2)}em;top:${(6.3 + Math.floor(i / 4) * 2.4).toFixed(2)}em"><b></b><b></b></i>`,
).join('');

/** Natural sorting's rows: a lesson's word, its number as one or two digits, and its title. */
const M47_ROWS = [
  ['n1', 1, 4],
  ['n2', 1, 3.2],
  ['n3', 1, 3.6],
  ['n4', 1, 2.8],
  ['n10', 2, 3],
  ['n11', 2, 3.4],
] as const;
const M47_HTML = M47_ROWS.map(
  ([cls, digits, title]) =>
    `<i class="row ${cls}"><b class="tx"></b>${'<b class="d"></b>'.repeat(digits)}<b class="ti" style="width:${title}em"></b>${digits === 2 ? '<i class="flag"><b></b></i>' : ''}</i>`,
).join('');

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
  'anchored-motion': {
    cls: 'm10',
    html: '<div class="sur scr"><i class="l1"></i><i class="l2"></i></div><b class="btn"></b><div class="sur pop"><i></i><i></i><i></i></div><i class="dot"></i><div class="cur"></div>',
  },
  'patient-validation': {
    cls: 'm11',
    html: '<i class="lab"></i><div class="sur fld"><i class="txt"></i><i class="cover"></i><i class="caret"></i></div><i class="help"></i><i class="ok"></i>',
  },
  'busy-buttons': {
    cls: 'm12',
    html: '<i class="sur row"></i><b class="btn"><i class="spin"></i><i class="tick"></i></b><div class="well"><i class="o1"></i></div><i class="rip r1"></i><i class="rip r2"></i><div class="cur"></div>',
  },
  'scroll-memory': {
    cls: 'm13',
    html: `<div class="sur pg"><div class="rows">${'<i><b></b><b></b></i>'.repeat(6)}<i class="on"><b></b><b></b></i>${'<i><b></b><b></b></i>'.repeat(3)}</div><u class="thumb"></u><div class="det"><b class="bk"></b><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></div></div><div class="cur"></div>`,
  },
  'latest-results': {
    cls: 'm14',
    html: '<div class="sur fld"><i class="glass"></i><i class="txt"></i><i class="caret"></i></div><div class="sur lst"><i class="r r1"></i><i class="r r2"></i><i class="r r3"></i><i class="upd"></i></div><i class="q q1"><b></b></i><i class="q q2"><b></b></i>',
  },
  'delayed-spinners': {
    cls: 'm15',
    html: '<div class="sur pnl"><b class="rf"></b><i class="r r1"></i><i class="r r2"></i><i class="r r3"></i><i class="spin"></i></div><i class="tl"><b class="fill"></b></i><i class="mk"></i><div class="cur"></div>',
  },
  'focus-return': {
    cls: 'm16',
    html: '<div class="sur lst"><i class="r r1"><b></b></i><i class="r r2"><b></b></i><i class="r r3"><b></b></i></div><div class="sur dlg"><i class="t"></i><i class="f"></i><b class="no"></b><b class="ok"></b></div><i class="ring"></i><b class="key"></b>',
  },
  'one-time-codes': {
    cls: 'm17',
    html: `<div class="sur msg"><i class="a"></i><i class="code"></i></div><div class="boxes">${[0, 1, 2, 3, 4, 5].map((k) => `<i style="--t:${(k * 0.04).toFixed(2)}s"></i>`).join('')}</div><i class="ok"></i><div class="cur"></div>`,
  },
  'enabled-submit': {
    cls: 'm18',
    html: '<div class="sur frm"><i class="sum"></i><i class="lab"></i><i class="fld"></i><i class="box"></i><i class="bl"></i><b class="btn"></b><i class="done"></i></div><div class="cur"></div>',
  },
  'still-carousels': {
    cls: 'm19',
    html: '<div class="sur vw"><div class="strip"><i class="s s1"><b></b><u></u></i><i class="s s2"><b></b><u></u></i><i class="s s3"><b></b><u></u></i></div></div><div class="dots"><i></i><i></i><i></i></div><b class="nx"></b><div class="cur"></div>',
  },
  'kept-drafts': {
    cls: 'm20',
    html: '<div class="sur win"><i class="tabs"></i><i class="hl"></i><i class="tl t1"></i><i class="tl t2"></i><i class="tl t3"></i><i class="dot"></i><i class="msg"></i><i class="fld"><i class="txt"></i><i class="cover"></i><i class="caret"></i></i><i class="ok"></i><b class="send"></b></div><div class="cur"></div>',
  },
  'ime-safe-enter': {
    cls: 'm21',
    html: '<div class="sur thr"><i class="in"></i><i class="in in2"></i><i class="out"></i></div><div class="sur fld"><i class="hl"></i><i class="k1"></i><i class="j1"></i><i class="u1"></i><i class="k2"></i><i class="u2"></i><i class="caret"></i></div><b class="snd"></b><b class="sur key"></b>',
  },
  'timeout-warnings': {
    cls: 'm22',
    html: '<div class="sur frm"><i class="t"></i><i class="l l1"></i><i class="l l2"></i><i class="l l3"></i><b class="snd"></b><i class="scr"></i></div><i class="trk"><b class="fill"></b></i><div class="sur dlg"><i class="h"></i><b class="cd"></b><b class="ok"></b><b class="no"></b></div><div class="cur"></div>',
  },
  'hoverable-popovers': {
    cls: 'm23',
    html: '<div class="sur post"><i class="av"></i><i class="nm"></i><i class="tm"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i></div><i class="br"></i><div class="sur pop"><i class="pa"></i><b class="fb"></b><i class="pn"></i><i class="pm"></i><i class="pc"></i></div><i class="gr"><b></b></i><div class="cur"></div>',
  },
  'editable-suggestions': {
    cls: 'm25',
    html: '<div class="sur fld"><i class="gl"></i><i class="tx"></i><i class="cp"></i><i class="wm"></i><i class="caret"></i></div><div class="sur lst"><i class="r r1"></i><i class="r r2"></i><i class="r r3"></i><i class="r r4"></i></div><i class="ok"></i><b class="sur key"></b>',
  },
  'edit-in-place': {
    cls: 'm26',
    html: '<div class="sur pg"><i class="hd"></i><i class="row r1"><b class="k"></b><b class="v"></b><b class="nv"></b><b class="c"></b></i><i class="ed"><b class="k"></b><b class="f"><u class="tx"></u><u class="caret"></u></b><b class="cn"></b><b class="sv"></b></i><i class="row r2"><b class="k"></b><b class="v"></b><b class="c"></b></i><i class="row r3"><b class="k"></b><b class="v"></b><b class="c"></b></i><i class="ring"></i></div><div class="cur"></div>',
  },
  'soft-limits': {
    cls: 'm27',
    html: '<i class="lab"></i><i class="lim"></i><div class="sur fld"><i class="mk"></i><i class="tx t1"></i><i class="tx t2"></i><i class="tx t3"></i><i class="tx t4"></i><i class="cov"></i><i class="cut"></i><i class="caret"></i></div><i class="dot"></i><i class="cnt"></i><i class="ok"></i><b class="btn"></b><div class="cur"></div>',
  },
  'scroll-safe-numbers': {
    cls: 'm28',
    html: '<div class="sur frm"><div class="ct"><i class="l l1"></i><i class="f f1"><b></b></i><i class="l l2"></i><i class="f f2"><b></b><u class="ok"></u></i><i class="l l3"></i><i class="f f3"><b></b></i><i class="sep"></i><i class="tl"></i><i class="tv"></i><b class="btn"></b></div></div><b class="whl"></b><div class="cur"></div>',
  },
  'type-to-select': {
    cls: 'm29',
    html: '<div class="sur fld"><i class="ph"></i><i class="chev"></i></div><div class="sur pop"><i class="hl"></i><div class="rows"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="p1"><b></b></i><i></i><i class="p2"><b></b></i><i class="on"><b></b></i><i></i><i></i></div></div><b class="sur k k1"></b><b class="sur k k2"></b><b class="sur k k3"></b>',
  },
  'thumb-reach': {
    cls: 'm30',
    html: `<svg viewBox="0 6 320 320">
      <path class="shade" d="M121 268C141 205 184 149 224 171C244 182 251 193 261 212C277 242 293 258 291 333H151C129 324 119 305 121 268Z"/>
    </svg>
    <div class="sur ph">
      <i class="zn"></i><i class="nt"></i><i class="tt"></i><i class="top"></i>
      <i class="lst"><i class="nw"></i><i class="r1"></i><i class="r2"></i><i class="r3"></i><i class="r4"></i><i class="r5"></i><i class="r6"></i></i>
      <i class="fab"></i>
    </div>
    <svg viewBox="0 6 320 320">
      <g transform="translate(70 6)">
        <path class="shade" d="M0 127Q-33 154 -26 195L-18 230C-18 245 -14 262 0 271Z"/>
        <path d="M0 148C-11 148 -22 147 -26 138C-29 131 -28 123 -23 117L-14 106C-6 97 3 99 5 108C8 118 5 128 0 131Z"/>
        <path d="M0 189C-18 190 -34 184 -37 172C-39 164 -37 157 -32 152Q-19 140 -7 139C4 138 10 144 10 156C10 165 7 174 0 175Z"/>
        <path d="M0 227C-17 226 -27 222 -31 214C-35 206 -34 195 -29 191Q-20 183 -9 182C2 181 7 186 7 198C7 207 4 214 0 215Z"/>
        <path d="M0 261C-9 258 -17 252 -20 244C-23 237 -25 226 -17 222C-9 218 1 224 3 230C6 238 4 248 0 251Z"/>
      </g>
      <path class="thumb" d="M203 340C220 301 229 271 207 254C196 246 191 246 183 241C168 232 163 220 170 209C177 198 186 197 195 202C207 209 215 214 222 215Q229 216 234 222C243 231 253 234 267 237Q276 238 284 247C294 258 298 259 298 282C298 301 289 315 292 340Z"/>
      <path class="nail" d="M189 230L179 224Q173 220 177 213L180 209Q184 202 191 206L200 212Q207 217 202 223L200 228Q195 234 189 230Z"/>
    </svg>`,
  },
  'steady-caret': {
    cls: 'm24',
    html: '<i class="lab"></i><div class="sur fld"><div class="txt"><i class="g a"></i><i class="g b"></i><i class="cm"></i><i class="g five"></i><i class="g seven"></i><i class="g c"></i><i class="g d"></i><i class="caret"><b class="tag"></b></i></div></div><i class="sur k k1"><b></b></i><i class="sur k k7"><b></b></i><div class="cur"></div>',
  },
  'unobscured-focus': {
    cls: 'm31',
    html: `<div class="sur pg"><div class="rows">${'<i><b></b><b></b></i>'.repeat(9)}<u class="ring"></u></div><i class="hd"><b class="lg"></b><b class="ct"></b></i><i class="ck"><b class="tx"></b><b class="ok"></b></i></div><b class="sur k k1"><svg viewBox="0 0 24 24"><path d="M12 4.5 4.5 12.5H9V19.5H15V12.5H19.5Z"/></svg><i></i></b><b class="sur k k2"><i></i></b>`,
  },
  'keyboard-reordering': {
    cls: 'm32',
    html: '<div class="sur lst"><i class="hd"></i><i class="row r1"></i><i class="row r2"></i><i class="row r3"></i><i class="row r4"><b class="fr"></b></i></div><b class="sur k sp"></b><b class="sur k up"></b><div class="sur say"><i class="spk"></i><i class="ln"></i></div>',
  },
  'actions-without-hover': {
    cls: 'm33',
    html: '<div class="sur lst"><i class="row r1"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin"></b><b class="bin"></b></u></i><i class="row r2"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin"></b><b class="bin"></b></u></i><i class="row r3"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin"></b><b class="bin"></b></u></i><i class="row r4"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin"></b><b class="bin"></b></u></i><i class="ring g1"></i><i class="ring g2"></i></div><b class="sur key"></b><i class="tip"></i><div class="cur"></div>',
  },
  'one-name-field': {
    cls: 'm34',
    html: '<i class="la"></i><i class="lb"></i><div class="sur fb"></div><div class="sur fa"><i class="tx"></i><i class="caret"></i></div><b class="btn"></b><i class="rl"></i><i class="rv"></i><i class="ok"></i><div class="cur"></div>',
  },
  'not-colour-alone': {
    cls: 'm35',
    html: '<i class="sw"><b></b></i><i class="lab"></i><div class="sur a"><i class="r r1 ok"><b class="ln"></b><b class="dot"></b></i><i class="r r2 bad"><b class="ln"></b><b class="dot"></b></i><i class="r r3 ok"><b class="ln"></b><b class="dot"></b></i></div><div class="sur b"><i class="r r1 bad"><b class="ln"></b><svg viewBox="0 0 16 16"><path d="M8 1.7 14.3 8 8 14.3 1.7 8Z M6.1 6.1l3.8 3.8M9.9 6.1l-3.8 3.8"/></svg><b class="wd"></b></i><i class="r r2 ok"><b class="ln"></b><svg viewBox="0 0 16 16"><path d="M8 1.9a6.1 6.1 0 1 1 0 12.2a6.1 6.1 0 1 1 0-12.2Z M5.4 8.2l1.8 1.8 3.5-3.7"/></svg><b class="wd"></b></i><i class="r r3 ok"><b class="ln"></b><svg viewBox="0 0 16 16"><path d="M8 1.9a6.1 6.1 0 1 1 0 12.2a6.1 6.1 0 1 1 0-12.2Z M5.4 8.2l1.8 1.8 3.5-3.7"/></svg><b class="wd"></b></i></div><div class="cur"></div>',
  },
  'drag-safe-backdrops': {
    cls: 'm36',
    html: '<div class="sur pg"><i class="hd"></i><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="ln l4"></i></div><i class="sh"></i><div class="sur dlg"><i class="t"></i><i class="n"></i><i class="well"><b class="sel"></b><b class="code"></b></i><b class="ok"></b></div><i class="dot"></i><div class="cur"></div>',
  },
  'dirty-dialog-guard': {
    cls: 'm37',
    html: '<i class="sur pg"></i><i class="shade"></i><div class="sur dlg"><i class="t"></i><i class="f"><i class="tx"></i><i class="caret"></i></i><b class="no"></b><b class="ok"></b><div class="ask"><i class="qt"></i><b class="dis"></b><b class="keep"></b></div></div><b class="key"></b>',
  },
  'literal-usernames': {
    cls: 'm38',
    html: '<i class="lab"></i><div class="sur fld"><i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i><i class="caret"></i><b class="badge no"><svg viewBox="0 0 16 16"><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6"/></svg></b><b class="badge ok"><svg viewBox="0 0 16 16"><path d="M4.4 8.3l2.4 2.4 4.8-5"/></svg></b></div><div class="sur kb"><i class="row r1"></i><i class="row r2"></i><i class="row r3"></i><b class="key sh"><svg viewBox="0 0 16 16"><path d="M8 2.8 3.2 8h2.7v4.8h4.2V8h2.7Z"/></svg></b><b class="key bk"></b><b class="key nb"></b><b class="key sp"></b><b class="key go"></b><i class="hit"></i></div>',
  },
  'skip-link': {
    cls: 'm39',
    html: `<div class="sur pg"><i class="hd"><b class="lg"></b><b class="t t1"></b><b class="t t2"></b><b class="t t3"></b></i><i class="sd">${'<b></b>'.repeat(7)}</i><b class="h"></b><b class="p1"></b><b class="p2"></b><u class="bt"></u><b class="nt"></b><u class="sk"></u><u class="rg"></u></div><b class="sur k k1"><svg viewBox="0 0 24 24"><path d="M3.5 12h12M11 7l5 5-5 5M20.5 6v12"/></svg><i></i></b><b class="sur k k2"><svg viewBox="0 0 24 24"><path d="M19.5 5v7.5H5M9.5 8l-4.5 4.5 4.5 4.5"/></svg><i></i></b>`,
  },
  'room-for-errors': {
    cls: 'm40',
    html: '<i class="lab"></i><div class="sur fld"><i class="tx"></i><i class="caret"></i></div><i class="room"></i><i class="r r1"><svg viewBox="0 0 16 16"><path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4"/></svg><b></b></i><i class="r r2"><svg viewBox="0 0 16 16"><path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4"/></svg><b></b></i><b class="btn"></b><i class="ring"></i><i class="dot"></i><div class="cur"></div>',
  },
  'back-closes-previews': {
    cls: 'm41',
    html: '<i class="ph"><i class="scr"><i class="url"><b></b><u></u></i><i class="hd"></i><i class="tl c1 r1"></i><i class="tl c2 r1 alt"></i><i class="tl c3 r1 go"></i><i class="tl c1 r2 alt"></i><i class="tl c2 r2"></i><i class="tl c3 r2 alt"></i><i class="tl c1 r3"></i><i class="tl c2 r3 alt"></i><i class="tl c3 r3"></i><i class="vw"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg><i class="pic"></i><i class="cap"></i></i><i class="nav"><b class="bk"><svg viewBox="0 0 16 16"><path d="M11 3.2v9.6L4 8Z"/></svg></b><b class="home"></b></i></i></i><i class="sur e e1"><b></b></i><i class="sur e e2"><b></b></i><i class="sur e e3"><b></b></i><div class="cur"></div>',
  },
  'two-step-backspace': {
    cls: 'm42',
    html: '<div class="sur mail"><i class="hd"></i><i class="dv dv1"></i><i class="lb"></i><i class="ch c1"><b></b></i><i class="ch c2"><b></b></i><i class="ch c3"><b></b></i><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="caret"></i><i class="dv dv2"></i><i class="sj"></i><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i></div><b class="sur key"><svg viewBox="0 0 24 24"><path d="M8.6 5.5h11.4v13H8.6L3.4 12Z M11.8 9.4l5.2 5.2M17 9.4l-5.2 5.2"/></svg></b>',
  },
  'keyboard-aware-sheets': {
    cls: 'm43',
    html: '<div class="sur ph"><i class="vw"><i class="hd"></i><i class="pic"><i class="tram"></i></i><i class="cm c1"></i><i class="cm c2"></i><i class="shd"></i><i class="sh"><i class="hdl"></i><i class="tt"></i><i class="fl"><i class="ch ca"></i><i class="ch cb"></i><i class="ch cc"></i><i class="caret"></i></i><b class="po"></b></i></i><i class="kb"><i class="row r1"></i><i class="row r2"></i><i class="row r3"></i><i class="sp"></i></i><i class="nt"></i></div>',
  },
  'slider-precision': {
    cls: 'm44',
    html: `<div class="sur pnl"><i class="lab"></i><i class="ok"></i><i class="fld"><b class="c c1"></b><b class="c c2"></b><b class="c c3"></b><b class="c c4"></b></i><i class="trk"><b class="fill"></b></i>${M44_DOTS}<i class="thumb"></i>${M44_TILES}</div><div class="cur"></div>`,
  },
  'accent-free-search': {
    cls: 'm45',
    html: '<div class="sur fld"><svg class="gl" viewBox="0 0 16 16"><path d="M10.2 10.2l3.3 3.3M11.25 7a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0Z"/></svg><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="caret"></i></div><div class="sur lst"><i class="r r1"><b class="nm"></b><b class="ct"></b></i><i class="r r2"><b class="nm"><u class="hl"></u></b><svg class="tk" viewBox="0 0 12 6"><path d="M1.5 4.2C3 1.6 4.6 1.6 6 3s3 1.4 4.5-1.2"/></svg><b class="ct"></b></i><i class="r r3"><b class="nm"></b><b class="ct"></b></i><i class="r r4"><b class="nm"><u class="hl"></u></b><svg class="tk" viewBox="0 0 12 6"><path d="M1.5 4.2C3 1.6 4.6 1.6 6 3s3 1.4 4.5-1.2"/></svg><b class="ct"></b></i><i class="r r5"><b class="nm"></b><b class="ct"></b></i></div>',
  },
  'scroll-edge-shadows': {
    cls: 'm46',
    html: `<div class="sur pg"><b class="h"></b><b class="n"></b><i class="rw"><i class="tr">${'<b></b>'.repeat(7)}<b class="s"></b></i><i class="sh sl"></i><i class="sh sr"></i></i>${'<i class="it"><b></b><b></b></i>'.repeat(3)}</div><div class="cur"></div>`,
  },
  'natural-sorting': {
    cls: 'm47',
    html: `<div class="sur pnl"><i class="hd"></i><i class="ok"></i><b class="bt"><svg viewBox="0 0 16 16"><path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M9.5 4h4.5M9.5 8h3.5M9.5 12h2"/></svg><i></i></b>${M47_HTML}</div><div class="cur"></div>`,
  },
  'safe-file-drop': {
    cls: 'm48',
    html: '<div class="sur pg"><i class="hd"></i><i class="lb l1"></i><i class="lb l2"></i><i class="f f1"><b></b></i><i class="f f2"><b></b></i><i class="lb l4"></i><i class="zn"><svg viewBox="0 0 16 16"><path d="M8 10.5V2.75M5 5.5l3-3 3 3M2.75 10v3.25h10.5V10"/></svg><b class="zt"></b><b class="zb"></b><i class="ch"><svg viewBox="0 0 16 16"><path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M6.25 8.25h4M6.25 10.75h2.75"/></svg><b></b></i></i><b class="bt"></b><i class="cv"><b></b></i></div><div class="dr"><div class="cur"></div><i class="sur doc"><svg viewBox="0 0 16 16"><path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M6.25 8.25h4M6.25 10.75h2.75"/></svg></i></div>',
  },
  'message-direction': {
    cls: 'm49',
    html: '<div class="sur chat"><i class="hd"></i><i class="nt"></i><i class="dv dv1"></i><i class="bb b1"><b class="ln"></b></i><i class="bb b2"><b class="ln"></b><b class="ex"><svg viewBox="0 0 8 16"><path d="M4 2.6v7.2M4 13.4v.1"/></svg></b></i><i class="bb b3"><b class="nm"></b><b class="ln"></b><b class="ex"><svg viewBox="0 0 8 16"><path d="M4 2.6v7.2M4 13.4v.1"/></svg></b></i><i class="dv dv2"></i><i class="fld"><b class="k k1"></b><b class="k k2"></b><b class="k k3"></b><b class="caret"></b></i><i class="snd"></i></div>',
  },
};

export const hasMini = (slug: string): boolean => slug in MINIS_BY_SLUG;

export function getMini(slug: string): MiniSpec {
  const mini = MINIS_BY_SLUG[slug];
  if (!mini) throw new Error(`Card "${slug}" has no miniature. Add one to src/cards/minis.ts and style it in src/cards/${slug}/mini.css.`);
  return mini;
}

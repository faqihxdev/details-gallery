const SHOT =
  '<svg class="shot" viewBox="0 0 60 45"><rect class="pg" x="0.6" y="0.6" width="58.8" height="43.8" rx="4"/><path class="top" d="M0.6 10V4.6a4 4 0 0 1 4-4h50.8a4 4 0 0 1 4 4V10Z"/><path class="tx" d="M8 18h14M43 18h9M8 32h12M42 32h9"/><rect class="ring" x="35" y="25" width="21" height="14" rx="7"/></svg>';

const CLOSE = '<svg class="x" viewBox="0 0 16 16"><path d="M4.75 4.75l6.5 6.5M11.25 4.75l-6.5 6.5"/></svg>';

const CTRL =
  '<svg viewBox="0 0 62 24"><path d="M15.5 9.2a5.6 5.6 0 1 0 0 7.6M25 4.5v11c0 2.3 1 3.3 3.4 3.3M21.2 8.3h7M36 18.8V8.3M36 12.6c.5-3 2.4-4.6 5.4-4.3M50 4v14.8"/></svg>';

const V = '<svg viewBox="0 0 24 24"><path d="M6 5.5 12 18.5 18 5.5"/></svg>';

export const mini =
  `<i class="edge ctrl"></i><i class="edge v"></i><div class="sur box"><i class="ln l1"></i><i class="ln l2"></i><i class="caret"></i><i class="clip"></i><b class="send"></b><i class="att">${SHOT}<b class="nm"></b><b class="sz"></b>${CLOSE}</i></div><i class="key ctrl">${CTRL}<u></u></i><i class="key v">${V}<u></u></i>`;

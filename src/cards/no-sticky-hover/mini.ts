const HEART = 'M8 13.4 2.9 8.3a3.15 3.15 0 0 1 4.45-4.45L8 4.5l.65-.65A3.15 3.15 0 0 1 13.1 8.3Z';
const SHARE = 'M8 10V2.4M5.2 5.1 8 2.4l2.8 2.7M4.9 7.4H3.4v6.1h9.2V7.4h-1.5';
const SAVE = 'M4.4 2.7h7.2v10.6L8 10.6l-3.6 2.7Z';

const share = `<svg viewBox="0 0 16 16"><path d="${SHARE}"/></svg>`;

export const mini =
  `<div class="sur ph">
      <svg class="pic" viewBox="0 0 128 120" preserveAspectRatio="xMidYMax slice"><path fill="#f9dcb8" d="M0 0h128v120H0Z"/><circle cx="92" cy="50" r="13" fill="#fff6e4"/><path fill="#a9bccb" d="M0 84 34 44l20 24 18-17 30 31 12-9 14 12v35H0Z"/><path fill="#7fa3b8" d="M0 88h128v32H0Z"/><path fill="#4f7a5d" d="M0 102q36-9 70 1t58 0v17H0Z"/><path fill="#e2694a" d="M26 112 43 84l17 28Z"/><path fill="#8f3a2a" d="M37 112l6-14 6 14Z"/></svg>
      <i class="bt b1"><svg viewBox="0 0 16 16"><path d="${HEART}"/></svg></i>
      <i class="bt b2">${share}<b class="stuck">${share}</b><b class="press">${share}</b></i>
      <i class="bt b3"><svg viewBox="0 0 16 16"><path d="${SAVE}"/></svg></i>
      <i class="ln"></i>
    </div>
    <i class="tip"></i>`;

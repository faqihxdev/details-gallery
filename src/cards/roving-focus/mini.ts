const icon = (path: string) => `<b><svg viewBox="0 0 16 16"><path d="${path}"/></svg></b>`;

const TOOLS = [
  'M4.8 3h3.8a2.4 2.4 0 0 1 0 4.9H4.8ZM4.8 7.9h4.4a2.55 2.55 0 0 1 0 5.1H4.8Z',
  'M7 3h4.6M4.4 13H9M9.4 3 6.6 13',
  'M4.5 2.6v4.3a3.5 3.5 0 0 0 7 0V2.6M4 13.4h8',
  'M2.8 3.5h10.4M5.2 6.5h5.6M2.8 9.5h10.4M5.2 12.5h5.6',
  'M9.8 2.4 13 5.6 7.4 11.2H4.2V8ZM2.8 13.8h10.4',
];

const tools = TOOLS.map(icon).join('');
const TAB = '<svg viewBox="0 0 24 24"><path d="M3.5 12h12M11 7l5 5-5 5M20.5 6v12"/></svg><i></i>';
const ARROW = '<svg viewBox="0 0 24 24"><path d="M4 12h16M14 6l6 6-6 6"/></svg>';

export const mini =
  `<div class="sur ed"><i class="ln ti"></i><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="bar">${tools}</i><i class="bar on">${tools}</i><u class="rg a"></u><u class="rg b"></u><u class="rg c"></u></div><b class="sur k k1">${TAB}</b><b class="sur k k2">${ARROW}</b><u class="lit"><u><b class="k k1">${TAB}</b><b class="k k2">${ARROW}</b></u></u>`;

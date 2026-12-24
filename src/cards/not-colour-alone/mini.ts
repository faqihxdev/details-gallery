import { CURSOR } from '../mini-parts';

const OK = '<svg viewBox="0 0 16 16"><path d="M8 1.9a6.1 6.1 0 1 1 0 12.2a6.1 6.1 0 1 1 0-12.2Z M5.4 8.2l1.8 1.8 3.5-3.7"/></svg><b class="wd"></b>';
const BAD = '<svg viewBox="0 0 16 16"><path d="M8 1.7 14.3 8 8 14.3 1.7 8Z M6.1 6.1l3.8 3.8M9.9 6.1l-3.8 3.8"/></svg><b class="wd"></b>';
const DOT = '<b class="dot"></b>';
const lines = '<i class="r r1"><b class="ln"></b></i><i class="r r2"><b class="ln"></b></i><i class="r r3"><b class="ln"></b></i>';
const marks = `<i class="a"><i class="r r1 ok">${DOT}</i><i class="r r2 bad">${DOT}</i><i class="r r3 ok">${DOT}</i></i><i class="b"><i class="r r1 bad">${BAD}</i><i class="r r2 ok">${OK}</i><i class="r r3 ok">${OK}</i></i>`;

export const mini = `<i class="sw"><b></b></i><i class="lab"></i><div class="sur a">${lines}</div><div class="sur b">${lines}</div><u class="marks">${marks}</u><u class="marks cvd">${marks}</u>${CURSOR}`;

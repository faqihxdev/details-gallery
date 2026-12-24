import { blocks } from '../mini-parts';

const KEY = [112, 175, 28] as const;

export const mini =
  `<i class="lab"></i><div class="sur fld"><i class="in"><i class="c c1"></i><i class="on"></i><i class="c c2"></i><i class="end"><i class="c c3"></i><i class="c c4"></i></i><i class="cover"></i><b class="badge"><b class="no"><svg viewBox="0 0 16 16"><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6"/></svg></b><b class="ok"><svg viewBox="0 0 16 16"><path d="M4.4 8.3l2.4 2.4 4.8-5"/></svg></b></b></i></div><div class="sur kb">${blocks('row r1', 1300, 132, KEY)}${blocks('row r2', 1168, 132, KEY)}${blocks('row r3', 904, 132, KEY)}<b class="key sh"><svg viewBox="0 0 16 16"><path d="M8 2.8 3.2 8h2.7v4.8h4.2V8h2.7Z"/></svg></b><b class="key bk"></b><b class="key nb"></b><b class="key sp"></b><b class="key go"></b><i class="hit"><b class="key sh"><svg viewBox="0 0 16 16"><path d="M8 2.8 3.2 8h2.7v4.8h4.2V8h2.7Z"/></svg></b></i></div>`;

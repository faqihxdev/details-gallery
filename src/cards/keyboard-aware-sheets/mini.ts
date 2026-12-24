import { blocks } from '../mini-parts';

const KEY = [70, 110, 18] as const;

export const mini =
  `<div class="sur ph"><i class="vw"><i class="hd"></i><i class="pic"><i class="tram"></i></i><i class="cm c1"></i><i class="cm c2"></i><i class="shd"></i><i class="sh"><i class="hdl"></i><i class="tt"></i><i class="fl"><i class="ch ca"></i><i class="ch cb"></i><i class="ch cc"></i><i class="caret"></i></i><b class="po"></b></i></i><i class="kb">${blocks('row r1', 840, 84, KEY)}${blocks('row r2', 756, 84, KEY)}${blocks('row r3', 588, 84, KEY)}<i class="sp"></i></i><i class="nt"></i></div>`;

import { CURSOR } from '../mini-parts';

const hours = [1, 2, 3, 4].map((n) => `<i class="hr h${n}"></i>`).join('');

/** A morning with two meetings. The call is dragged up to the half hour between them and let go a little low: the dashed box is where the hand has it. */
export const mini =
  `<div class="sur cal">${hours}<b class="ev e1"></b><b class="ev e2"></b><i class="held"></i><b class="ev call"></b><i class="hand"></i></div>${CURSOR}`;

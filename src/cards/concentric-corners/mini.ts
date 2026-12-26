const view = '<b class="sun"></b><b class="far"></b><b class="near"></b>';

/** What a rounded corner leaves out of a square one. */
const corner = '<u class="cut"><svg viewBox="0 0 46 46"><path d="M-1.5-1.5H46V0A46 46 0 0 0 0 46H-1.5Z"/></svg></u>';

/** The red is what the ball leaves free at the corner of a picture with the frame's radius. */
export const mini =
  `<div class="sur frm"><i class="pic">${view}</i><i class="pic on">${view}</i>${corner.repeat(4)}` +
  '<svg class="gap" viewBox="0 0 140 140"><path d="M20 66V46A26 26 0 0 1 46 20H66A46 46 0 0 0 20 66Z"/></svg><b class="bl"></b></div>';

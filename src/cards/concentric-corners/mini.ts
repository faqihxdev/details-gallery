const view = '<b class="sun"></b><b class="far"></b><b class="near"></b>';

/** What a rounded corner leaves out of a square one. */
const corner = '<svg class="cut" viewBox="0 0 46 46"><path d="M-1.5-1.5H46V0A46 46 0 0 0 0 46H-1.5Z"/></svg>';

/** The frame's corner and the picture's in the end share the centre the dashed circles are drawn round. */
export const mini =
  `<div class="sur frm"><i class="pic">${view}</i><i class="pic on">${view}</i>${corner.repeat(4)}` +
  '<svg class="arc" viewBox="0 0 140 140"><circle class="o" cx="46" cy="46" r="46"/><circle class="o" cx="46" cy="46" r="26"/><circle class="dot" cx="46" cy="46" r="4"/></svg></div>';

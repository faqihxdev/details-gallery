import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Snap into line',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#ffa369',
  cardSummary: 'An event let go a few pixels from 10:00 starts at 10:00. A hand gets close and never exact, so what it drags goes to the sensible place it is nearest.',
  description:
    'A hand gets close, and never exact. A drag ends a few pixels from where it was meant to, and in this calendar a pixel is more than half a minute. Taken literally, a call meant for 10:00 starts at 10:07 and runs into the next meeting, at a time nobody chose. So the places near the hand decide: the quarter hours, and the edge of a neighbour. Here the call moves in steps of 15 minutes, which is 24 px, so it clicks from line to line while it is dragged and always stands where it will land. A place flush against another event pulls from a little further, 16 px instead of 12 px. Calendars work this way: Fantastical snaps a dragged event to 15 minutes, and FullCalendar to its slot, half an hour unless told otherwise. Where there is no grid, things snap to each other, from 8 px away in tldraw, Excalidraw and GIMP, and from 20 px in jQuery UI. The cost is that the places beside a line cannot be reached. Baudisch and colleagues at Microsoft Research named that in 2005: to put something close to a line, people first have to turn snapping off. So give a way out, and here teams disagree: holding Shift does it in Fantastical, Alt in PowerPoint, Control in Figma and Command in Keynote. This card takes Shift. Their own answer, snap-and-go, stops the object at the line for a few pixels of travel instead of jumping it there, so nothing is out of reach, but only a mouse or a trackpad can do that, not a finger or a pen. The idea holds for a slider that stops at round numbers, a clip in a timeline, a crop handle, a window, a card on a board. Leave it out where the values in between are the point, such as a colour or a volume.',
  seoDescription:
    'Drag a call to 10:00 in two calendars. One keeps it where the hand let go, at 10:07 and over the next meeting. The other snaps it to the quarter hour.',
  keywords: [
    'snap to grid',
    'drag snapping',
    'calendar drag 15 minutes',
    'snap threshold',
    'alignment guides',
    'magnetic snapping',
    'snap-and-go',
    'UI micro-interactions',
  ],
  doRule:
    'On pointermove, round what is dragged to the nearest step (15 minutes in a calendar) or to a neighbour’s edge within 8 to 16 px, and draw it there. Skip the rounding while Shift is held. Arrow keys move by the same steps.',
  dontRule:
    'Set the position straight from clientY, so an event starts at 10:07. Don’t snap only on pointerup, when the jump is a surprise, or snap a colour or a volume, where the values in between are wanted.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'No amount of care takes the last few pixels out of a drag, so the calendar rounds them off instead of recording them.',
    },
    {
      slug: 'fitts-law',
      how: 'A start of exactly 10:00 is a target 1.6 px tall. Snapping makes it 32 px tall, and nothing on the screen gets bigger.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches Call in each calendar. Up and Down Arrow move it: by 15 minutes from wherever it stands in Without, and to the next quarter hour in With.',
      'With Shift held, the arrows move it by one minute on both cards. Escape puts back an event that is being dragged.',
    ],
    pointerAndTouch: [
      'Holding Shift during a drag in With places the call by the minute. A finger has no Shift, so on a phone the odd minute has to come from somewhere else: in a real calendar, the event’s own time field.',
      'The dashed box is where the hand has the call, and the distance between the two is the pull. Switching Show the pull off hides it.',
      'Dragging is the subject of this card, so it offers the arrow keys and no buttons. A real calendar also sets the time without a drag, by a press that opens the event, as WCAG 2.5.7 asks.',
      'A snap can be felt too: a Force Touch trackpad on a Mac taps the finger when a dragged object comes into alignment.',
    ],
    screenReader: [
      'Call is a slider whose value is read as its times, such as 10:00 to 10:30, so each arrow key is answered with the new time and any meeting it now overlaps.',
      'A drag says nothing on its way. When the call is let go, where it went and any meeting it overlaps are announced once, politely.',
      'The overlap is also a number under the calendar, so the red band is not the only sign of it.',
    ],
    motion:
      'In With the call moves from line to line in 110 ms, and each step has a soft click when Sound is on. Under prefers-reduced-motion it jumps. Nothing moves unless it is dragged or a key is pressed.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};

import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Quiet the rest',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#e313aa',
  cardSummary: 'Point at one line of many and the others fade back in their places, so the one you asked about can be followed through the tangle.',
  description:
    'Six lines that cross make a tangle, and colour alone will not lead anyone through it: six colours cannot all be far apart, and a line has new neighbours after every crossing. Most charts answer the pointer with a dot or a slightly thicker line, which marks one spot and leaves the tangle as it was. Fade the others instead. The line someone points at keeps its full colour and its name, and the rest drop to about a fifth of their strength, in their places, so the one can be followed and still be compared with the others. Highcharts does this out of the box, with the other series at 0.2 opacity, while Chart.js leaves it to be built. Two things make it work. The pointer answers to the nearest line, not only to the 2 px that are drawn, and it stays on that line until it is plainly nearer another, or every crossing flashes the whole chart from one line to the next. And the rest come back when the pointer leaves the chart, not in each gap on the way from one line to another. The idea holds wherever someone asks about one of many: the seats of one fare on a seat map, one person’s meetings in a shared calendar, one customer’s rows in a table, one entry in a legend. Do not fade what still has to be read or pressed: the other names here go grey and stay sharp, because they are the way to the next line. Where teams differ is how far the rest should go. Here they keep a pale version of their own colour. Vega-Lite’s example turns them grey as well, which is quieter and loses which was which.',
  seoDescription:
    'Follow one team through a league chart of six crossing lines. Without, the highlight jumps at every crossing; with, the other five fade and it stands clear.',
  keywords: [
    'chart hover highlight',
    'graph',
    'legend',
    'dim other series',
    'inactive series opacity',
    'line chart interaction',
    'bump chart',
    'focus and context',
    'UI micro-interactions',
  ],
  doRule:
    'When one line is hovered, focused or tapped, fade the other series to about 0.2 opacity and keep it and its name at full strength. Hit-test to the nearest line, hold it through crossings, and restore on pointerleave of the whole chart.',
  dontRule:
    'Answer a hover with only a dot or a thicker stroke, switch lines at every crossing, or flash back to full strength in the gap between two lines. Don’t fade names or controls that still have to be read or pressed.',
  principles: [
    {
      slug: 'recognition',
      how: 'A team’s name stands at one end of its line and its first round at the other. With the rest faded, the eye goes from one to the other without carrying a colour through every crossing.',
    },
  ],
  a11y: {
    keyboard: [
      'Each name is a button, after the chart, in the order the teams finished. Focus does what pointing does: that line stands out, and in With the others fade.',
      'Enter or Space holds the line, as a tap does, and the button says so with aria-pressed. Pressing it again lets go.',
    ],
    pointerAndTouch: [
      'In both windows the pointer answers to the nearest line anywhere over the chart, so nobody has to land on 2 px. In With it then stays on that line until another is 12 px nearer.',
      'A tap or a click holds a line until the next one. A finger can then be dragged along the held line at any slope. Until a line is held, an up or down drag over the chart scrolls the page.',
      'The faded lines keep their own colour at a fifth of its strength, so they can still be compared against, and their names turn a grey that keeps 4.5:1.',
      'Six colours cannot all be told apart, least of all by someone who sees red and green alike. So the names stand at the ends of the lines, and the line that stands out is also thicker and drawn on top.',
    ],
    screenReader: [
      'The chart is one image with a short description. Each name’s button adds where its team stood after the first and the last round.',
      'The fade is an answer for the eye and is not announced. What came of following a line is read out once, in a polite live region.',
    ],
    motion: 'Nothing travels. The fade takes 140 ms, and under reduced motion it happens at once.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};

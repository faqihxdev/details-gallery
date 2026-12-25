import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Concentric corners',
  category: 'Controls',
  group: 'Buttons and actions',
  colour: '#f9a5af',
  cardSummary:
    'A rounded box inside a rounded box has a smaller radius, the outer one less the gap, so the gap between them is as wide at the corner as along the sides.',
  description:
    'A picture, a button or a field often sits close to the edge of a rounded card. Give both the same radius and the gap between them grows at the corner, to 1.41 times its width along the sides: 12 px becomes 17 px. Few people could say what is wrong, but the inner box looks loose in its frame. The curves run parallel only when they are drawn round the same centre, and that makes the inner radius the outer one less the gap: 28 px less 12 px is 16 px. Written as calc(var(--radius) - var(--gap)), it stays right when either one changes. CSS works this way inside a single box: its padding curve is the border radius less the border, and its content curve is that less the padding. So a border counts as part of the gap, and an img given both padding and border-radius already has its picture cut to the right curve. When the gap is as wide as the radius, the inner corner is square. Past that no radius keeps the gap even, the two corners are too far apart to be compared, and the inner box can have a small radius of its own. There is room for error too: each pixel the inner radius is off changes the gap at the corner by 0.4 px, so the next size down from a set of radius tokens is often close enough, while the same size is not. Vercel’s interface guidelines ask for nested radii that are concentric, and Apple has built it in since iOS 26, where a ConcentricRectangle takes its corners from the shape around it.',
  seoDescription:
    'Roll a ball through the gap between a rounded card and its picture. With one radius for both it comes loose at the corner; with the gap taken off, it fits.',
  keywords: [
    'concentric corners',
    'nested border radius',
    'inner border radius formula',
    'border-radius calc padding',
    'ConcentricRectangle',
    'rounded corners CSS',
    'UI polish',
  ],
  doRule:
    'Give a box that sits in the corner of a rounded box the radius calc(var(--radius) - var(--gap)), where the gap is the outer box’s border plus its padding. At 0 or less, leave it square or give it 2 to 4 px.',
  dontRule:
    'Use one radius for a card and for the picture, button or field set against its edge: the gap between them is then 1.4 times as wide at the corner. An inner radius larger than the outer one is worse.',
  principles: [],
  a11y: {
    keyboard: [
      'The ball is a slider too: the arrow keys roll it, and Home and End take it to either end of the gap.',
      'Gap is an ordinary slider. The arrow keys change it by 2 px, and Home and End go to 4 px and 28 px.',
      'A focus ring is one more curve round the same corner. An outline drawn with outline-offset keeps the button’s centre and grows its radius by the offset, so the ring stays concentric without a radius of its own.',
    ],
    pointerAndTouch: [
      'The radius changes how a button looks, not how easy it is to press. Keep its 44 px height whatever the gap leaves.',
      'The numbers are worked out from the frame and the picture as the browser drew them. The view under each picture is its top left corner at three times the size.',
      'Drag the ball by hand: it keeps to the gap wherever the pointer goes, and it answers a press in an area of at least 44 px.',
    ],
    screenReader: [
      'The ball says whether it is at the side, at the corner or along the top, and once it is past the corner, whether it fitted. The two gaps under it are plain text.',
      'When the slider is let go, or a key moves it, the result for each picture is read out once.',
    ],
    motion: 'Nothing here moves on its own. The ball follows the hand and the corner follows the slider, with no transition.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-25',
};

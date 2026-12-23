import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'No sticky hover',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#be87fc',
  cardSummary: 'On a touch screen a tapped button lights up only while it is pressed, and does not stay lit as if it were on.',
  description:
    'A finger cannot hover, but browsers pretend that it does so that pages made for a mouse still work. After a tap they send the mouse events a click would have had, and :hover starts to match the button. Nothing then tells the browser that the finger has gone, so the hover style stays. In Chrome 159, with a phone’s touch screen emulated, it began as the finger lifted, was still there three seconds and a scroll later, and went at the next tap somewhere else. The report of the same thing in Safari on the iPhone, WebKit bug 158517, has been open since 2016. A Share button that stays lit looks switched on, and a photo you have just unliked looks as if you still like it. Put hover styles inside @media (hover: hover), which matches when the main way of pointing can hover, and give the press a style of its own with :active. Tailwind does the first part for you since version 4: its hover: classes now carry that media query. A laptop with a touch screen still slips through. The query answers for its trackpad, so hover styles apply there, and a tap on the screen leaves one behind. The CSS specification says media queries cannot tell the two apart. Teams that mind use script to set the hover style only for a pointer whose pointerType is "mouse", which is close to what React Aria’s useHover does. Others accept it, provided that on never looks like hover.',
  seoDescription:
    'Tap Share on two drawn phones. In one the button stays lit after the finger lifts; the other keeps its hover style inside @media (hover: hover).',
  keywords: [
    'sticky hover',
    'hover stays after tap',
    'media hover hover',
    'touch screen hover styles',
    'Tailwind hover mobile',
    'active state on iPhone',
    'UI micro-interactions',
  ],
  doRule:
    'Put :hover styles inside @media (hover: hover) and give the press its own :active style. Show that a button is on with aria-pressed and something hover never uses, such as a filled icon.',
  dontRule:
    'Write a bare :hover rule. A touch screen keeps matching it after a tap, so Share looks switched on, and a like just taken back looks as if it is still there.',
  a11y: {
    keyboard: [
      'Tab reaches Like, Share and Save, and Enter or Space presses them. A key press leaves no hover behind, so both cards act the same, and focus has its own ring.',
    ],
    pointerAndTouch: [
      'The phone is drawn, and Finger, under Point with, makes your mouse act as a fingertip: nothing lights as it passes over, and the last button tapped is the one :hover would match. Mouse gives you the real :hover, and both cards light the button under it.',
      'On a real touch screen nothing is pretended. Without has a plain :hover rule and With has the media query, and your browser does the rest. It keeps one hover for the whole page, so a tap in With also clears Without.',
      'Safari on the iPhone shows :active only when a touchstart listener is there, by Apple’s own guide, so the buttons have an empty one. Each button is at least 44 px to a finger.',
    ],
    screenReader: [
      'Like and Save say whether they are pressed, from aria-pressed. The light a tap leaves behind is never read out, so Without misleads only people who can see it.',
      'What each tap did, and whether the button stayed lit, is announced once, politely. After Tap Share in both, the two results are read together, Without first. The line that shows what :hover matches is hidden.',
    ],
    motion:
      'A button’s light fades in and out over 140 ms and its icon dips when pressed. Under prefers-reduced-motion both change at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

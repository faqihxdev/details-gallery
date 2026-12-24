import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Tactile controls',
  category: 'Motion',
  group: 'Motion',
  colour: '#dc5215',
  cardSummary: 'Controls lean under the pointer, go down under the finger and spring back, so people feel that they were heard.',
  description:
    'A control that gives nothing back feels dead, and people press it again to be sure. Apple’s guidelines ask for a press state on every custom button, because without one people wonder whether it is accepting their input. So answer the hand before you answer the request: an arrow leans the way it goes, a button sinks as the finger lands and springs back as it lifts, and a heart, a switch or a tick pops into place. The same holds for tabs, cards, list rows, sliders and anything else that can be pressed. How strong it is depends on the app: a bank stays calm where a game can bounce. It also depends on how often. The first press gets the whole spring, and presses in a row get a smaller and quicker one each time, until it settles at a nudge. Teams draw that line in different places: some designers animate nothing that comes from the keyboard or is used a hundred times a day.',
  seoDescription:
    'Press the same button, heart, switch and tick box twice over: one set only changes state, the other leans, sinks, springs back and calms down when repeated.',
  keywords: [
    'press animation',
    'button feedback',
    'active state',
    'hover animation',
    'spring animation',
    'tactile UI',
    'UI micro-interactions',
  ],
  doRule:
    'On pointerdown, not click, scale a layer inside the control to about 0.97 in 60 ms, so its hit area stays still, then spring back on release. Lean on hover inside @media (hover: hover), pop in what turns on, and make quick repeats smaller and faster.',
  dontRule:
    'Change state on click with no sign before it. Don’t replay the full bounce on every press of a control people use again and again, or make them wait for it to finish.',
  principles: [
    {
      slug: 'response-time-limits',
      how: 'A press state waits for no server, so it can always arrive inside the tenth of a second in which a movement still feels like your own.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves through Like, the checkbox, the switch and Next step in each window. Space presses all four, and Enter presses the two buttons. A key press sinks and springs like a click.',
      'Keyboard focus gets the same hint as the pointer: the arrow leans and the heart grows, beside the focus ring.',
    ],
    pointerAndTouch: [
      'With answers on pointerdown. First sign counts from there to the frame that draws the first change, the same way on both sides, so in Without it includes the time you hold.',
      'A tap can be over before a frame is drawn, so With stays down for at least 70 ms. If a touch turns into a scroll, or you slide off before letting go, the control springs back and nothing changes. With plain CSS, :active does most of this, but Apple’s guide says Safari on iOS applies it only when the element handles a touch event, such as an empty touchstart.',
      'The hit area of a button stays still while its face sinks or lifts. If the whole button shrank, a press at its edge would end up outside it and be lost.',
      'Hover hints are left out where there is no hover. Every target is at least 44 px tall, and the whole row works the checkbox and the switch.',
    ],
    screenReader: [
      'Like exposes aria-pressed, and the other two are a native checkbox and one with the switch role, so each change is read out by the control itself. Next step reads the new step from a polite live region.',
      'The motion says nothing that the state does not. Both sides have the same names, words and sounds, and each sound plays when the state changes.',
    ],
    motion:
      'Under prefers-reduced-motion nothing leans, sinks or springs, and Calm and Lively are the same. With darkens the control at once on pointerdown instead, so the press is still answered before the change.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};

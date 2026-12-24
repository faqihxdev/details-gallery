import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Stretchy edges',
  category: 'Motion',
  group: 'Motion',
  colour: '#712afe',
  cardSummary: 'Pulled past its end, a strip of photos follows a little and springs back, so the end never feels stuck.',
  description:
    'A strip that stops dead under a finger says nothing: it could be the end, or the app could have frozen. Let it follow past the end instead, less and less the further it is pulled, and spring back when it is let go. That says two things at once: this is the end, and it heard you. The idea holds for anything a hand moves up to a limit: a sheet pulled above its top, a map zoomed past its closest view, a slider’s thumb, a picture panned to its border. Often it is free. Native scrolling bounces on an iPhone and stretches from Android 12, and Chrome 145 brought the effect to scrollers inside a page, so use a native scroller where you can and don’t turn it off with overscroll-behavior: none. You have to build it where your own code moves the thing from pointer events, as many carousels and sliders do. The formula here is moved = pull × 0.55 × width ÷ (width + 0.55 × pull). Apple has not published it: a developer, @chpwn, described it in 2012 as what iPhone scrolling uses, and the gesture library @use-gesture credits the same post. Teams disagree on how much to give. @use-gesture leaves it off, and starts at 0.15 when it is switched on. Swiper has it on. react-slick moves by a flat 35% of the pull, so its resistance never grows. A calm app can give less, but some.',
  seoDescription:
    'Drag two photo strips past their last photo. One stops dead under the finger; the other follows with growing resistance and springs back.',
  keywords: [
    'rubber banding',
    'rubber band scrolling',
    'overscroll bounce',
    'carousel edge resistance',
    'elastic drag bounds',
    'rubberband formula 0.55',
    'UI micro-interactions',
  ],
  doRule:
    'When pointer events move a carousel, sheet or map past its limit, keep following with growing resistance: moved = pull × 0.55 × size ÷ (size + 0.55 × pull). On pointerup spring back from there. Native scrolling does this itself on phones.',
  dontRule:
    'Clamp the position so it stops dead under the finger, or let it slide away freely. Don’t set overscroll-behavior: none on a native scroller only to tidy it, and don’t leave an arrow key at the end unanswered.',
  principles: [
    {
      slug: 'fluid-interfaces',
      how: 'Apple’s designers point out that without the give you could not tell a frozen phone from one that is at the top of its page.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches Previous, Next and the strip. Left and Right Arrow move one photo from any of them.',
      'At either end the With strip answers an arrow key, Previous or Next with a small nudge that way and back. Pressed again at once, the nudge gets smaller, and a key held down nudges once.',
      'Play a drag past the end runs the same drag through both strips, so the difference shows without a pointer.',
    ],
    pointerAndTouch: [
      'Drag with a mouse or a finger. The strip keeps the pointer until it is let go, even outside the browser window, and can be caught while it is still moving.',
      'touch-action: pan-y leaves up and down to the page, so it still scrolls from a finger on the photos, and two fingers still zoom.',
      'Previous and Next do the same with one press, as WCAG 2.5.7 asks of anything that is dragged. At an end they look switched off but still take the press.',
    ],
    screenReader: [
      'Each album is a region with its name, the number of the photo shown, and the photos as a named list.',
      'The new photo, or that this is already the last one, is announced once, politely, on both cards. The lines behind the photos are hidden.',
    ],
    motion:
      'The strip returns on a spring that starts from where it was let go, at the speed it had. Under prefers-reduced-motion a drag still follows the finger and still resists, then the strip goes back at once, and a press at the end lights a bar on that edge instead of nudging.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};

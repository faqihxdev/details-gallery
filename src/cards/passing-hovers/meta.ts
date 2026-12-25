import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Passing hovers',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#a45eff',
  cardSummary: 'A preview opens when the pointer stops on its link, and not when the pointer crosses the link on its way to something else.',
  description:
    'A pointer on its way somewhere crosses whatever lies in between. If every link it enters opens a preview, previews go off along its path, and one can open over the button it was heading for and take the press. What tells the two apart is speed: someone who wants the preview stops on the link, and someone passing does not. Nielsen Norman Group says it this way: “the best cue for determining user intent is that the user’s mouse actually stops on the element”. Here a stop is a pointer that stays within 6 px for 100 ms, the numbers the hoverIntent plugin uses. A real stop gets its preview a tenth of a second later, and a crossing opens nothing, however many links are in the way. A delay counted from the moment the pointer enters does half the job. It still opens for a slow crossing, and it makes every real stop wait the whole delay. Teams differ here. Wikipedia’s page previews wait 150 ms on a link before they fetch and 500 ms in all, and Radix’s hover card waits 700 ms unless told otherwise, both without looking at speed: simpler to build, and slower every time. Libraries leave the choice to you. The hover delay is 0 by default in Floating UI, Tippy.js and Bootstrap, and Floating UI’s restMs, which waits for the pointer to rest, is off until you set it. The rule holds for anything that opens on hover: a menu in a navigation bar, a card on a name, a tooltip. Once open, the preview stays while the pointer moves onto it, as in Hoverable popovers, and what the pointer is travelling towards inside an open menu is Safe triangle’s business.',
  seoDescription:
    'Rest on a link, then move straight to Save. One article opens a preview for every link the pointer crosses; the other waits until the pointer stops.',
  keywords: [
    'hover intent',
    'hoverIntent',
    'link preview on hover',
    'hover card delay',
    'restMs',
    'page previews',
    'UI micro-interactions',
  ],
  doRule:
    'Open a hover preview, card or menu only once the pointer has stopped on its trigger: less than 6 px of travel in 100 ms of pointermove, or restMs in Floating UI. Open at once on keyboard focus.',
  dontRule:
    'Open on pointerenter, mouseover or :hover, which fire for a pointer that is only crossing. A fixed delay alone is not the fix: it still opens for a slow crossing and makes every real stop wait.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'The press was aimed well. A card arrived under the pointer after the hand had set off, which no amount of care avoids, so the fix is to stop opening it.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to a link and its preview opens at once on both cards, because moving focus is deliberate. Enter follows the link, and Tab moves on and closes the preview.',
      'Escape closes the preview and leaves focus on the link. Under a pointer it stays closed until the pointer leaves the link and comes back.',
      'Opening a page moves focus to its Back button, and Back returns it to the link it came from without opening the preview again.',
    ],
    pointerAndTouch: [
      'A stop is a mouse or pen that stays within 6 px for 100 ms while it is on a link. The slack is for a hand that is never quite still. Show pointer path draws a ring where the pointer last stopped and a dot every 40 ms since, so the dots lie far apart where it was fast, and it outlines each link the pointer crossed without stopping.',
      'On both cards the link, the 8 px gap and the preview are one area, and the preview closes 300 ms after the pointer leaves all three.',
      'A finger never hovers, so the first tap on a link opens its preview and a second tap, or a tap on the preview, follows it. A tap elsewhere closes it. Other apps use a long press, or keep previews for pointers and let a tap go straight to the page.',
    ],
    screenReader: [
      'An open preview describes its link through aria-describedby and has the tooltip role, so it is read after the link’s name and is never a stop of its own. The link alone leads to the page.',
      'Saving, opening a page, going back and closing with Escape are each announced once, politely. The counts and the pointer’s path are not announced.',
    ],
    motion:
      'The preview fades in and drops a few pixels. Under prefers-reduced-motion it appears at once. The dots of the pointer’s path are drawn without motion.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};

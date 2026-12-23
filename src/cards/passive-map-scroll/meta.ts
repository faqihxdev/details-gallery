import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Passive map scroll',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#d87974',
  cardSummary: 'Scrolling the page passes over an embedded map, which zooms only when you hold Ctrl or ⌘.',
  description:
    'Someone opens a café’s page and scrolls down to the opening hours. Halfway there the pointer is over the map, and the map takes the wheel: the page stops, and the map zooms out until the café is a dot in the whole city. On a phone, a finger that lands on a full-width map drags the map and not the page. Map libraries start out this way, since on a page that is only a map the wheel should zoom it. Leaflet’s scrollWheelZoom and the scrollZoom of Mapbox and MapLibre are on by default. A map inside a longer page should let the scroll through, zoom on Ctrl or ⌘ + scroll, move with two fingers, and say so when someone tries the other way. Mapbox and MapLibre do all of that with cooperativeGestures: true, and Google Maps with gestureHandling: "cooperative", which its default, auto, picks for a map in an iframe but not on every page. Leaflet’s reference lists no such option, so there you turn scrollWheelZoom off and handle the wheel yourself. Teams disagree on the way in. Some sites have you click the map first and then give it the wheel, which needs no key but is easy to set off by accident. If you choose that, take the wheel back as soon as the pointer or the focus leaves the map.',
  seoDescription:
    'Scroll a café’s page with the pointer over its map. One map takes the wheel and zooms out to the whole city; the other lets the page scroll on.',
  keywords: [
    'embedded map scroll',
    'scrollWheelZoom',
    'cooperativeGestures',
    'gestureHandling cooperative',
    'Ctrl + scroll to zoom',
    'two fingers to move the map',
    'scroll trap',
    'UI micro-interactions',
  ],
  doRule:
    'Let one finger and a plain wheel over an embedded map scroll the page; zoom on Ctrl or ⌘ + wheel, move with two fingers, and hint so. Set cooperativeGestures: true (Mapbox, MapLibre) or gestureHandling: "cooperative" (Google).',
  dontRule:
    'Embed a map in a scrolling page with its default wheel zoom and one-finger drag, such as Leaflet’s scrollWheelZoom: true, so a scroll that crosses the map stops there and zooms it.',
  a11y: {
    keyboard: [
      'Each map is one Tab stop: the arrow keys move it, and + and − zoom it. Tab goes on to its Zoom in and Zoom out buttons and then out of the map, so it never holds focus. Page Down scrolls the café’s page from the map, and the arrow keys do from the buttons.',
      'Scroll for me plays the same scroll through both windows, and Reset both puts them back. Both leave focus on the button.',
    ],
    pointerAndTouch: [
      'In With, the map ignores a plain wheel, and Ctrl or ⌘ + scroll zooms it about the pointer. Most browsers send a trackpad pinch as a wheel event with ctrlKey set, so a pinch zooms the map too. The map cancels those events in a listener that is not passive, or the browser would zoom the whole page. A mouse can drag either map.',
      'On a touch screen, one finger over the With map scrolls the page, by touch-action: pan-x pan-y, and two fingers move and zoom the map. In Without, one finger drags the map. The window is short, so a finger beside or below it always scrolls this page.',
      'The zoom buttons work in both without a wheel, a key or a second finger. They look 32 px wide and answer in a 44 px area.',
    ],
    screenReader: [
      'The map has the application role, so the arrow keys reach it, with a name and a line on its keys. The hint over it is hidden from screen readers, since it answers a wheel or a finger.',
      'What a scroll did is announced once, after it stops, with the distance the page moved and the zoom. Zoom buttons announce the new zoom.',
    ],
    motion:
      'The map glides between zooms, and the page scrolls smoothly when Scroll for me turns the wheel. Under prefers-reduced-motion both jump.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

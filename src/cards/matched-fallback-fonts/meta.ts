import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Matched fallback fonts',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#ff56fe',
  cardSummary:
    'The font shown while the web font loads is sized to match it, so lines break in the same places and nothing jumps when it arrives.',
  description:
    'With font-display: swap, text shows at once in a stand-in font and changes when the web font arrives. The two are rarely the same width, so lines break in new places, and everything below them moves while someone is reading or about to press a button. The fix is a second @font-face that takes a font the device already has with local(), and resizes it. size-adjust is the web font’s average letter width divided by the stand-in’s, and ascent-override, descent-override and line-gap-override are the web font’s own values divided by size-adjust. Chrome’s article on font fallbacks goes through the sums. Here the web font is Instrument Sans, and the numbers were read from the font files with Capsize: Times becomes 112.7% and Arial 102.7%. Each weight needs its own, as Arial Bold becomes 98.1%. It is a match on average, so a line can still break differently. We set this text at every width from 230 to 340 px in Chrome. The button moved at 83 of the 111 widths with Times as it is and at 4 with Times sized, and at 20 with Arial and 3 with Arial sized. So start with a stand-in of the same kind, then size it. Tools do this for you: the fonts option in Astro and next/font both do it by default, Fontaine is a plugin for other builds, and Capsize gives you the CSS. No one font is on every device, so name several: Arial for Windows, macOS and iOS, Liberation Sans, made to the same widths, for many Linux desktops, and Roboto, with numbers of its own, for Android. Where none is found, the browser goes on to the next name in font-family, unsized, and the text may jump as before. Safari has had size-adjust since 17 and the other three only since 27.3, in December 2026. With line-height set as a number, lines keep their height without them. Set column widths in em or rem: ch follows each font’s own zero, 0.67 em in Instrument Sans and 0.57 em in the sized Arial, so a column set in it changes width when the font arrives. Teams differ on the swap itself. Some choose font-display: optional, which keeps the stand-in for that page view unless the web font is there almost at once: nothing changes under the reader, but a first visit on a slow connection may never show the web font. Preloading the font helps it win that race and does not promise it.',
  seoDescription:
    'Open a page on a slow connection and watch the web font arrive. Without a sized stand-in the button jumps; with size-adjust and local() it stays put.',
  keywords: [
    'font fallback',
    'size-adjust',
    'ascent-override',
    'font-display swap',
    'layout shift web fonts',
    'CLS',
    'FOUT',
    'next/font adjustFontFallback',
  ],
  doRule:
    'After the web font in font-family, name an @font-face with src: local("Arial"), size-adjust, ascent-override, descent-override and line-gap-override worked out from both fonts, one for each weight. Astro’s fonts option, next/font and Fontaine generate it. Set line-height as a number.',
  dontRule:
    'Load a web font with font-display: swap over a plain sans-serif, or with no fallback named, which shows the browser’s own serif. Lines rewrap and buttons move when the font arrives.',
  a11y: {
    keyboard: [
      'Tab goes through each page’s Reload and Save my place, then the tray. The stand-in is a native radio group, so the arrow keys change it, and each change opens both pages again.',
      'Reload keeps focus while the page opens, so it can be pressed again, even before the font has arrived.',
    ],
    pointerAndTouch: [
      'A press that lands where the button used to be is reported as a miss, with how far it had moved.',
      'Save my place is 44 px tall, and Reload has a 44 px hit area. Each page keeps room for its longer layout, so the jump stays inside the card.',
    ],
    screenReader: [
      'A change of font is silent in a screen reader. The jump is felt by people who see the page, and most by those who zoom in or lose their place easily.',
      'After Reload, how far the button moved and how many lines changed is announced politely. Reload both announces the two results together.',
    ],
    motion:
      'The jump is not an animation, so prefers-reduced-motion does not stop it. Only a sized stand-in does. Under that setting the loading bar here stays empty until the font arrives.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

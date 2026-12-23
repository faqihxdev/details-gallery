import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'No focus zoom',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#fe51d1',
  cardSummary:
    'A field’s text is 16 px or more on a phone, so an iPhone does not zoom the page in when the field is tapped and push the button off the side.',
  description:
    'When you tap a field on an iPhone, Safari makes sure its text can be read: it zooms the whole page until that text looks 16 px tall. Text of 14 px, which many designs use in fields, zooms the page to 1.14×, and 12 px to 1.33×. The page is then wider than the screen, so whatever sits on the right goes off the side, often the button for that very field, and the page stays zoomed after the field is left until the person pinches it back. The rule is in WebKit’s own code: the zoom is 16 divided by the field’s text size. Other browsers on the iPhone are built on WebKit too. An iPad does not do it, and Chrome on Android zooms only on pages not made for phones. The fix is to give inputs, selects and textareas 16 px text. If the design wants smaller text on a computer, keep 16 px for touch with @media (pointer: coarse). Many kits go by width instead, as shadcn/ui does with text-base and md:text-sm, and an iPhone on its side is wide enough to get the small text back. In November 2026 WebKit stopped zooming when the change would be under 10%, which covers 15 px text, but iPhones without that change still zoom. Teams disagree about the other fix, maximum-scale=1 in the viewport meta tag. It does stop this zoom, and since iOS 10 Safari still lets people pinch, so some sites set it for iPhones only. Chrome on Android takes it at its word unless a setting overrides it, so people cannot pinch to zoom at all, which fails WCAG 1.4.4. Text of 16 px needs neither.',
  seoDescription:
    'Tap a field with 13 px text on a drawn iPhone and the page zooms until the button is off the side. At 16 px the page stays put. Try sizes from 12 to 16 px.',
  keywords: [
    'iOS Safari input zoom',
    'prevent zoom on focus iPhone',
    'input font-size 16px',
    'maximum-scale=1 accessibility',
    'user-scalable=no',
    'pointer coarse media query',
    'mobile form UX',
  ],
  doRule:
    'Give every input, select and textarea a font-size of at least 16 px on touch screens. If the design wants smaller text on desktop, set 16 px in @media (pointer: coarse), not by screen width.',
  dontRule:
    'Ship 12 to 15 px field text to phones, so Safari on iPhone zooms the page on focus, or stop the zoom with maximum-scale=1 or user-scalable=no, which block pinch zoom on Android.',
  a11y: {
    keyboard: [
      'Tab to the field in either phone and it takes focus as a tap would: in Without the page zooms in, in With it stays. Enter presses Find.',
      'In Without, Tab from the field to Find slides the zoomed page sideways to show it. The result line says how far it had to go.',
    ],
    pointerAndTouch: [
      'The iPhone and its zoom are drawn, since a desktop browser does not zoom on focus. The drawn page is 390 px wide, as on an iPhone, and its zoom is worked out by WebKit’s rule. The keyboard is left out, as it would be below the part of the phone you see.',
      'On an iPhone the fields carry the real text sizes, so Safari zooms this page itself on Without. The drawing then stays still, and the result line reads the zoom from Safari.',
      'A zoomed page slides sideways with a finger, a wheel or a mouse drag. Find keeps a 44 px hit area.',
      'Nothing here stops people zooming on purpose. Larger text in the field helps everyone read what they type.',
    ],
    screenReader: [
      'The field has a real label, Find a market near you. What the page did on focus and what Find found are each announced once, politely.',
      'Search for me reads out both results together at the end. The text size and the zoom under each phone are plain text, not live regions.',
    ],
    motion:
      'The drawn page zooms in 300 ms. Under prefers-reduced-motion it changes size at once, and Search for me jumps to Find instead of sliding.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

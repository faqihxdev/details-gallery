import type { ExhibitMeta } from '../types';

export const meta: ExhibitMeta = {
  slug: 'generous-hit-targets',
  title: 'Generous hit targets',
  medium: 'Small icons, touch and mouse',
  category: 'Controls',
  cardSummary: 'Keep icons small and crisp, and give each one an invisible 44 px hit area.',
  description:
    'A 16 px icon looks right in a toolbar, but a fingertip covers about three times that. When only the glyph itself is clickable, people miss, tap again and blame themselves. Padding the hit area out to 44 px changes nothing you can see and almost everything you can feel.',
  seoDescription:
    'Tap 16 px toolbar icons with and without invisible 44 px hit areas and watch the hit and miss counters. See how larger touch targets fix missed taps.',
  keywords: [
    'hit targets',
    'touch target size',
    '44px tap target',
    'Fitts’s law',
    'icon button accessibility',
    'UI micro-interactions',
  ],
  doRule:
    'Extend the clickable area of small controls to at least 44 by 44 px with padding or a pseudo-element, and space neighbours so their areas don’t overlap.',
  dontRule:
    'Make the hit area the size of the glyph. Don’t enlarge the icon to compensate either, which only adds visual weight.',
  tryPrompt: 'Tap each icon quickly and a little off-centre, the way a thumb would.',
  a11y: {
    keyboard: [
      'Every icon is a real button: Tab reaches it, and Space or Enter toggles it.',
      'The focus ring wraps the glyph with a 4 px offset, so it reads the same on both trays.',
    ],
    pointerAndTouch: [
      'On the With tray each button’s hit area is 44 by 44 px and no two areas overlap, which meets WCAG 2.5.5 Target Size (Enhanced).',
      'The Without tray’s 16 px targets fall short of even the 24 px minimum in WCAG 2.5.8. That failure is the comparison.',
    ],
    screenReader: [
      'Buttons expose a name and their aria-pressed state. The glyphs are hidden from assistive technology.',
      'Hits and misses are announced through an aria-live="polite" status line, and “Show hit areas” is a checkbox with role="switch".',
    ],
    motion:
      'The tap ripple and icon pop are skipped under prefers-reduced-motion. The status line and counters carry the same information.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};

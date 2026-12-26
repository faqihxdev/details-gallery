import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Anchored motion',
  category: 'Motion',
  group: 'Motion',
  colour: '#d43fd9',
  cardSummary: 'A menu grows out of the button that opened it, and shrinks back into it.',
  description:
    'A popover that scales up from its own centre, or always drops from the same corner, appears from nowhere. Growing it from the control that was pressed ties the two together: the eye is already there, and the motion says where the menu came from and where it will go when it closes. The two cards here share one scale, one curve and one duration. Only transform-origin differs.',
  seoDescription:
    'Open menus from four corners of a screen: one scales from its own centre, the other grows from its button with an origin-aware transform-origin.',
  keywords: [
    'transform-origin',
    'origin-aware animation',
    'popover animation',
    'menu transition',
    'spatial continuity',
    'motion design',
    'UI micro-interactions',
  ],
  doRule:
    'Set a popover’s transform-origin to the point on its edge nearest the control that opened it, so it grows out of that control and shrinks back into it.',
  dontRule:
    'Leave transform-origin at the centre, or pin it to one corner, whatever opened the popover.',
  principles: [
    {
      slug: 'fluid-interfaces',
      how: 'A menu that goes back the way it came has a place where it lives, so you know where to press to see it again.',
    },
  ],
  a11y: {
    keyboard: [
      'Each trigger is a button in the tab order. Enter or Space opens its menu and moves focus to the first item; Down Arrow and Up Arrow open it on the first or last item.',
      'In a menu, Up and Down Arrow move through the items and wrap, Home and End jump to the ends, and Enter or Space picks one. Escape closes the menu and returns focus to its trigger. Tab closes it and moves on, so focus is never trapped.',
      'Speed is a native range input: arrow keys step between 0.25× and 1×, and Home and End jump to the limits.',
    ],
    pointerAndTouch: [
      'Triggers and menu items are at least 44 px tall and wide, and everything works with a tap: nothing depends on hover.',
      'Pressing the trigger again, pressing anywhere else on its screen, or picking an item closes the menu. Pressing another trigger swaps menus: one shrinks while the next grows.',
      'A press while a menu is still moving reverses it from where it is.',
    ],
    screenReader: [
      'Each trigger exposes aria-haspopup, aria-expanded and aria-controls. Each menu has the menu role, is named by its trigger and holds menuitem buttons, and a closed menu is hidden from assistive technology.',
      'What a menu grew from, or shrank into, is announced through an aria-live="polite" status line. The origin mark is decorative and hidden.',
    ],
    motion:
      'Under prefers-reduced-motion neither menu scales or fades: both appear and close at once, and the status line says so.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};

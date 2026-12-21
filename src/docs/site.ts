import type { CardFamily } from '@/cards/types';

/** Who makes the site, for structured data and share cards. */
export const AUTHOR = {
  '@type': 'Person',
  name: 'faqihxv',
  url: 'https://x.com/faqihxv',
  sameAs: ['https://x.com/faqihxv', 'https://github.com/faqihxdev'],
} as const;

export const X_HANDLE = '@faqihxv';

export interface DocLink {
  href: string;
  title: string;
  summary: string;
  /** One SVG path on a 24-unit grid, drawn as a stroke. */
  icon: string;
}

/** The pages besides the deck and the cards. The wordmark menu shows them by icon and title; llms.txt adds the summary. */
export const PAGES: readonly DocLink[] = [
  {
    href: '/about',
    title: 'About',
    summary: 'What details.gallery is, and how to read a card.',
    icon: 'M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17Z M12 11v5.2 M12 7.8v.1',
  },
  {
    href: '/docs',
    title: 'Docs',
    summary: 'How details are chosen, and a skill that teaches them to coding agents.',
    icon: 'M12 7C10.2 5.6 7.6 5 4 5.2v12.6c3.6-.2 6.2.4 8 1.8 1.8-1.4 4.4-2 8-1.8V5.2C16.4 5 13.8 5.6 12 7Z M12 7v12.6',
  },
  {
    href: '/skill',
    title: 'Skill',
    summary: 'Every detail and the accessibility floor, as the SKILL.md file a coding agent reads.',
    icon: 'M6 3.5h8l4 4v13H6Z M14 3.5v4h4 M9 12h6 M9 15.5h6',
  },
  {
    href: '/design-language',
    title: 'Design language',
    summary: 'The rules the site itself is built by.',
    icon: 'M4.5 4.5h6v6h-6Z M17 4a3.3 3.3 0 1 1 0 6.6a3.3 3.3 0 1 1 0-6.6Z M7.5 13.5l3.5 6h-7Z M14 14h6v6h-6Z',
  },
];

/** The sections of /docs, in reading order. */
export const DOC_SECTIONS = [
  { id: 'choosing', title: 'How details are chosen', summary: 'The four tests a detail passes to become a card.' },
  { id: 'agents', title: 'For agents', summary: 'Every detail, and the accessibility floor, as a skill for coding agents.' },
] as const;

export const FAMILIES: Record<CardFamily, { title: string; test: string }> = {
  Intent: {
    title: 'Intent',
    test: 'The same input could mean two things, and the app acts on the one the person meant.',
  },
  Feedback: {
    title: 'Feedback',
    test: 'The app shows what it is doing, honestly and at the moment it helps.',
  },
  Layout: {
    title: 'Layout',
    test: 'Controls sit where hands and eyes can reach them, and stay there.',
  },
  Input: {
    title: 'Input',
    test: 'Every action works from a mouse, a touch screen and a keyboard alike.',
  },
};

/**
 * The skill's groups, by what an agent is building, so it can read only the ones that match
 * its screen. Every card is in exactly one (src/cards/check.ts); within a group cards keep
 * their rank.
 */
export const SKILL_GROUPS: readonly { title: string; slugs: readonly string[] }[] = [
  {
    title: 'Forms and fields',
    slugs: [
      'kept-drafts',
      'ime-safe-enter',
      'one-name-field',
      'forgiving-inputs',
      'steady-caret',
      'scroll-safe-numbers',
      'literal-usernames',
      'patient-validation',
      'enabled-submit',
      'edit-in-place',
      'one-time-codes',
      'soft-limits',
      'room-for-errors',
      'two-step-backspace',
      'slider-precision',
      'safe-file-drop',
    ],
  },
  {
    title: 'Buttons and actions',
    slugs: ['generous-hit-targets', 'actions-without-hover', 'undo-over-confirm', 'thumb-reach', 'busy-buttons'],
  },
  {
    title: 'Dialogs, menus and popovers',
    slugs: [
      'focus-return',
      'hoverable-popovers',
      'safe-triangle',
      'drag-safe-backdrops',
      'dirty-dialog-guard',
      'type-to-select',
      'tooltip-warmup',
      'back-closes-previews',
      'keyboard-aware-sheets',
    ],
  },
  {
    title: 'Pages, lists and search',
    slugs: [
      'unobscured-focus',
      'keyboard-reordering',
      'editable-suggestions',
      'skip-link',
      'scroll-memory',
      'drag-dead-zone',
      'latest-results',
      'accent-free-search',
      'scroll-edge-shadows',
      'natural-sorting',
      'message-direction',
    ],
  },
  {
    title: 'Loading, saving and status',
    slugs: ['timeout-warnings', 'not-colour-alone', 'skeleton-screens', 'delayed-spinners', 'optimistic-updates'],
  },
  {
    title: 'Motion',
    slugs: ['still-carousels', 'interruptible-motion', 'anchored-motion'],
  },
];

export interface AccessItem {
  title: string;
  rule: string;
  why: string;
}

/**
 * The floor: what makes an interface usable by everyone. Every card assumes them, and the
 * skill lists them. One can still get a card of its own when it passes the four tests.
 */
export const ACCESS: readonly AccessItem[] = [
  {
    title: 'Focus you can see',
    rule: 'Keyboard focus always shows a clear ring. Style `:focus-visible`, and never remove the outline without a replacement.',
    why: 'Without it, a keyboard user cannot tell which control a key press will reach.',
  },
  {
    title: 'Focus never hidden',
    rule: 'A focused control scrolls clear of sticky headers and footers, with `scroll-padding` the height of the bar.',
    why: 'A control hidden under a bar can be pressed without being seen (WCAG 2.4.11).',
  },
  {
    title: 'Hidden means unfocusable',
    rule: 'A closed menu or off-screen panel leaves the Tab order until it opens, with `hidden`, `inert` or `visibility: hidden`.',
    why: 'Otherwise Tab disappears into links nobody can see.',
  },
  {
    title: 'Real buttons',
    rule: 'Anything clickable that is not a link is a `<button>`.',
    why: 'Tab reaches it, Enter and Space press it, and screen readers name it, all for free.',
  },
  {
    title: 'Real links',
    rule: 'Anything that goes to another page is an `<a href>`.',
    why: 'Middle-click, Cmd-click, Copy link and the address preview all work only on a link.',
  },
  {
    title: 'Linked labels',
    rule: 'Every field has a `<label>` tied to it.',
    why: 'Clicking the text works the control, and screen readers announce what the field is.',
  },
  {
    title: 'Actions without hover',
    rule: 'Actions that appear on hover also appear on focus, and stay visible on touch screens.',
    why: 'A keyboard and a finger have no hover, so the action is otherwise out of reach.',
  },
  {
    title: 'More than dragging',
    rule: 'Anything that can be dragged can also be moved with the keyboard or a button.',
    why: 'Some people cannot hold a press while moving the pointer (WCAG 2.5.7).',
  },
  {
    title: 'Paste allowed',
    rule: 'Password and code fields never block paste.',
    why: 'Password managers, and people who cannot type long strings, depend on it (WCAG 3.3.8).',
  },
  {
    title: 'One stop per group',
    rule: 'A toolbar, tab list or radio group is one Tab stop, with the arrow keys moving inside it.',
    why: 'Otherwise passing a toolbar costs a key press for every button in it.',
  },
  {
    title: 'A way past the navigation',
    rule: 'The first Tab on a page offers a link that skips to the main content.',
    why: 'Otherwise every page starts with the same run through the navigation.',
  },
  {
    title: 'Less motion when asked',
    rule: 'Under `prefers-reduced-motion: reduce`, large movement becomes a fade or an instant change.',
    why: 'Large motion can bring on dizziness and nausea for people with vestibular disorders.',
  },
];

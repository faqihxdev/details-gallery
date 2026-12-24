import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Soft limits',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#6a8a1f',
  cardSummary: 'A field over its limit keeps the whole paste, marks what is over and counts down, instead of cutting it silently.',
  description:
    'A field with a hard limit stops taking letters at the limit. Typing into it, people at least feel the keys stop working. Pasting into it, the browser keeps what fits and drops the rest, and nothing says so: the end of a bio written somewhere else is gone, often mid-word, and it is saved that way. A soft limit keeps everything, marks the part that is over, and counts down to the limit as they type, then up when they pass it. They choose what to cut, and the form only refuses to save while the text is too long.',
  seoDescription:
    'Paste a long bio into two fields limited to 100 characters. One cuts the end off without a word; the other keeps it all, marks the excess and counts.',
  keywords: [
    'character count',
    'character limit',
    'maxlength paste',
    'textarea limit UX',
    'GOV.UK character count',
    'form field limits',
    'UI micro-interactions',
  ],
  doRule:
    'Let a field take more than its limit, mark the characters over it, and show how many are left or too many. Read the count out once typing pauses, and refuse to save only while the text is over.',
  dontRule:
    'Rely on maxlength alone, so a paste over the limit loses its end without a word and is saved cut short.',
  principles: [
    {
      slug: 'postels-law',
      how: 'The field is liberal about what it holds and strict about what it saves, so the limit is kept and nothing is thrown away.',
    },
    {
      slug: 'error-recovery',
      how: 'Marking the words that are over turns “too long” into something you can see and cut.',
    },
  ],
  a11y: {
    keyboard: [
      'Each field is a textarea with Save after it. Saving the With field while it is over the limit keeps the text, marks the field invalid and puts focus back in it with the caret at the end, so you can trim it there.',
      'Paste for me and Reset both leave focus on the button. Paste for me pastes into both fields the way a browser would, so the Without field keeps only the first 100 characters.',
    ],
    pointerAndTouch: [
      'The fields use 16 px text, so phones do not zoom in on them, and grow with their text up to six lines. Save and the tray buttons have 44 px hit areas.',
      'Pasting on a phone works the same way. Paste for me is there for anyone who would rather not copy a long text first.',
    ],
    screenReader: [
      'Each field has a real label and points at its limit and its count with aria-describedby. The marks over the excess are drawn behind the field and hidden from screen readers; the count says how many characters are over.',
      'The With count is announced politely once typing pauses for a second, not on every key, and a failed save is announced once with how much is over. The Without card announces the cut, which the field itself never does. The hint and counts are plain text, not live regions.',
    ],
    motion:
      'Only the meter under the With field slides as the count changes. Under prefers-reduced-motion it jumps.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};

import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Forgiving inputs',
  category: 'Forms',
  group: 'Forms and fields',
  colour: { c: '#0bb3a4', hi: '#66e5d8', lo: '#067a72', k: '#067d73' },
  cardSummary:
    'Accept spaces, dashes, and country codes, tidy them up, and wait until blur before showing errors.',
  description:
    'People type phone numbers the way they were written down, with spaces, dashes or a country code. The field should do the tidying, and wait until someone has finished typing before telling them anything is wrong.',
  seoDescription:
    'Interactive Without vs. With demo of forgiving form inputs: accept pasted phone formats, avoid hard maxlength truncation, validate on blur, and clear errors live.',
  keywords: [
    'forgiving inputs',
    'form validation UX',
    'reward early punish late',
    'phone number input UX',
    'blur validation',
    'UI micro-interactions',
  ],
  doRule:
    'Accept common formats and tidy them up. Show an error when the person leaves the field, then clear it as soon as the number is fixed.',
  dontRule:
    'Reject spaces, cut pasted text short with a hard length limit, or flag an error on the first keystroke.',
  principles: [
    {
      slug: 'postels-law',
      how: 'With spaces, with dashes or with +65 in front it is still the same number, so the field takes any of them and passes on one tidy version.',
    },
  ],
  a11y: {
    keyboard: [
      'Tabbing out of the forgiving field triggers blur validation without interrupting typing mid-entry.',
      'Submitting an invalid value returns focus straight to the field so keyboard users can correct it immediately.',
    ],
    pointerAndTouch: [
      'Uses type="tel", inputmode="tel", and autocomplete="tel-national" so mobile devices open the phone keypad and support autofill.',
      'Avoids a hard maxlength limit so pasting formatted numbers like “+65 9123 4567” is never silently cut short.',
    ],
    screenReader: [
      'Helper hint and error text both connect via aria-describedby, with aria-invalid="true" set only when an error is active.',
      'Validation errors announce through aria-live="polite" and saved confirmations announce through role="status".',
    ],
  },
  publishedAt: '2026-11-29',
  updatedAt: '2026-12-01',
};

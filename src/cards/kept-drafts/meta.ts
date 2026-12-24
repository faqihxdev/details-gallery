import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Kept drafts',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#099268',
  cardSummary: 'A half-written reply survives a reload, Back or a switch to another thread, and goes once it is sent.',
  description:
    'People leave a reply half written all the time: to check another thread, to look something up, or because the page reloaded under them. A field that keeps its text only in the page loses it each time, and nobody types a long reply twice with the same care. Saving the draft on the device as it is typed, one for each thread, means switching away is safe. Coming back puts the text where it was, with the caret at the end. Sending it deletes the saved copy, so a message that has gone never comes back as a draft.',
  seoDescription:
    'Type half a reply, then switch thread or reload. One message box throws the text away; the other keeps a draft per thread and clears it once sent.',
  keywords: [
    'draft autosave',
    'save draft localStorage',
    'unsaved changes',
    'session resume',
    'lost form data on reload',
    'message composer UX',
    'UI micro-interactions',
  ],
  doRule:
    'Save what is typed on the device as it is typed, one draft for each thread or record. Put it back with the caret at the end when the person returns, and delete it once the message is sent.',
  dontRule:
    'Keep unsent text only in the page, so a reload, Back or a switch to another thread throws it away, or keep a draft after its message has been sent.',
  principles: [
    {
      slug: 'restored-state',
      how: 'Half a reply is as much a part of the thread you left as its messages are, so it should be there when you come back.',
    },
  ],
  a11y: {
    keyboard: [
      'Each card’s threads are a tab list: Left and Right Arrow switch thread, and Home and End jump to the first and last. Tab moves on to the reply field and Send.',
      'Ctrl+Enter, or Cmd+Enter on a Mac, sends from the field, and Enter on its own starts a new line. A restored draft puts the caret after the last character.',
    ],
    pointerAndTouch: [
      'Thread tabs are 40 px tall with a 44 px hit area, Send keeps a 44 px hit area, and the reply field uses 16 px text, so phones do not zoom in on it.',
      'Type for me types the same reply into both cards for anyone who would rather watch. Stepping into a field stops it and hands the typing over.',
    ],
    screenReader: [
      'Threads are tabs with aria-selected, and a thread holding a saved draft adds “draft” to its name. The reply field is labelled with the person it replies to.',
      'Losing a draft, getting one back and sending are announced once, politely. “Draft saved” is shown but not announced, so typing is never interrupted. The storage readout and counts are plain text, not live regions.',
    ],
    motion:
      'A reloaded card fades back in over 240 ms, like a page coming back. Under prefers-reduced-motion it appears at once.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};

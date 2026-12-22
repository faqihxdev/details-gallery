import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Sign-in return',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#96acfe',
  cardSummary: 'Press Save while signed out, and signing in brings you back to the same page with the save done, not to the home page.',
  description:
    'Someone who presses Save, Reply or Follow while signed out wants that done, and the sign-in is a detour. When it ends on the home page, what they were looking at is gone, nothing was saved, and they have to find it again. In an article from 2019, Baymard reports that 34% of the sites in its benchmark do not take people to their intended path after they sign in. Two things have to come through the sign-in: the page, and the press. The page can travel in the address, such as /sign-in?return=/fern-gorge. Anyone can write a link like that, so check it on the server before following it, and accept only an address on your own site. An unchecked one is an open redirect: a link to your real sign-in page that hands people on to a copy of it. Checking for a slash at the start is not enough, since //evil.example starts with one too, so parse the address and compare its origin with yours. Keep the press in the session rather than in the address, so a crafted link cannot save or follow something for whoever opens it. Whether to finish the action depends on what it is. A save is easy to see and easy to undo, and the person has already asked for it, so finish it. For a payment, a delete or a post other people will see, bring them back with everything as they left it and the button one press away. A sign-in with nothing waiting still returns to the page it started from.',
  seoDescription:
    'Press Save while signed out, then sign in. One site drops you on the home page with nothing saved; the other returns to the same page, already saved.',
  keywords: [
    'redirect after login',
    'return URL',
    'post-login redirect',
    'pending action after sign in',
    'open redirect',
    'sign in flow UX',
    'UI micro-interactions',
  ],
  doRule:
    'When a signed-out person presses Save, carry the page’s path and the action through sign-in, then return there and finish it. Follow a return address only on your own origin. Before a payment or a delete, wait for one more press.',
  dontRule:
    'Send everyone to the home page after sign-in and forget what they pressed, or redirect to a return address you have not checked, which is an open redirect.',
  a11y: {
    keyboard: [
      'Tab to Save and press Enter. Focus moves to the Sign in heading, and the next Tab reaches Sign in as Mia. In With, focus then lands back on Save, now reading Saved, with the page scrolled where it was. In Without, it lands on the home page’s heading, above a list of ten walks.',
      'Not now goes back to the walk with focus on Save, and nothing is left waiting. All walks puts focus on the walk you left. A held Enter presses a button once, so it cannot run on through the pages.',
    ],
    pointerAndTouch: [
      'Every button is at least 44 px tall, and rows in the list are 46 px. Save stays at the foot of the walk’s page while the page scrolls.',
      'The sign-in has no fields, so no password manager opens and nothing is sent. Presses counts from the Save that asked for the sign-in until that walk is saved.',
    ],
    screenReader: [
      'Where the sign-in led, and whether the walk is saved, is announced once, politely. The hint shows the same words and is hidden from assistive technology once they have been spoken.',
      'Save reads Saved when it is done, and a saved walk says so in the list. The address and what is waiting are plain text, not live regions.',
    ],
    motion:
      'Each page slides a few pixels in from the side it comes from. Under prefers-reduced-motion it appears at once.',
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
};

import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Show what is ready',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#03b1cf',
  cardSummary:
    'A screen made of several parts shows each one as it arrives, in the place kept for it, so one slow part does not hold up the rest.',
  description:
    'A screen is often made of parts that come from different places and take different times. The shortest code waits for all of them and then draws the screen, so the slowest part sets the wait for everything. Here the next meeting is in after 0.3 s and sits unseen for 3 s behind a chart, and the Join button someone came for cannot be pressed. Both screens send the same four requests at the same moment and have every answer at the same moment. The only difference is when each part is shown. Give each part its own place, held at its final size from the first frame, and fill it when its answer comes. With plain requests that is one request and one loading state for each part, in place of a single await Promise.all. In React it is a Suspense boundary round each part: one boundary shows everything inside it together, and separate ones fill in as their content becomes available. A server can send the parts the same way. Next.js calls this streaming: a loading.js covers the whole page, and a Suspense boundary round a part streams that part on its own. Do not cut the screen too fine. Parts that are read together arrive together: a name with its picture, a total with the rows it adds up. A dozen pieces popping in one after another are harder to follow than three or four, and React’s documentation says that boundaries “should not be more granular than the loading sequence that you want the user to experience”. Teams differ on quick screens. When every part is in within a few hundred milliseconds, some hold them and show the screen once, complete, which is calmer than four changes in a blink. The case for separate parts grows with the gap between the fastest and the slowest. A part that fails says so in its own place, with its own Try again, and the others stay. Awaited together, one failure takes the whole screen with it, since Promise.all rejects as soon as any of its promises does. None of this is for a screen that was open a moment ago. That one shows the copy it has at once, as Instant cached views does.',
  seoDescription:
    'Load a Today screen whose four parts take different times. One waits for all of them; the other shows each as it arrives, so Join is there in 0.3 s, not 3 s.',
  keywords: [
    'progressive loading',
    'Suspense boundaries',
    'streaming HTML',
    'Promise.all loading state',
    'partial loading',
    'incremental rendering',
    'UI micro-interactions',
  ],
  doRule:
    'Give each separately fetched part its own loading boundary (a Suspense boundary, a streamed chunk or its own query) and a placeholder of its final size. Show each as it resolves. A failed part shows its error and Try again in place.',
  dontRule:
    'Put one await Promise.all, loader or isLoading flag in front of the whole screen: the slowest request then hides every part, and one failure blanks them all. Don’t split what is read together into many tiny pop-ins.',
  principles: [
    {
      slug: 'occupied-time',
      how: 'The three seconds the chart takes are spent reading the weather and joining the meeting, where the other screen has only grey bars to watch.',
    },
    {
      slug: 'response-time-limits',
      how: 'Join is there in 0.3 s, inside the second that a train of thought holds, however long the slowest part takes.',
    },
  ],
  a11y: {
    keyboard: [
      'Reload and Join are ordinary buttons. A part that is still loading holds nothing to focus, so Tab goes from Reload to Join as soon as the meeting is in.',
      'Try again on a failed part moves focus to that part, where its content comes back. On the screen that failed as a whole, focus goes to the Today heading.',
      'Slowest part is a native range input: the arrow keys change it by 0.5 s, and Home and End go to 1.5 s and 6 s. Both screens load again at each step by key, and when a pointer lets the slider go.',
    ],
    pointerAndTouch: [
      'Every part has its final size from the first frame. Join appears exactly where its placeholder was, and nothing moves when a later part fills in, so a press on its way to Join lands on Join.',
      'Reload, Join and Try again are 40 px tall with a 44 px hit area.',
    ],
    screenReader: [
      'Each part is a named region with aria-busy="true" while it loads, and its placeholder shapes are hidden from assistive technology.',
      'One polite role="status" message says that the screen has finished and how long Join took. Parts are not announced one by one, which would interrupt four times in three seconds.',
      'A failed part says so in words in its own place. The hint shows the same result and is hidden from assistive technology once it has been spoken.',
    ],
    motion:
      'Nothing moves at any setting. Under prefers-reduced-motion the placeholders stop pulsing and each part appears at once instead of fading in.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};

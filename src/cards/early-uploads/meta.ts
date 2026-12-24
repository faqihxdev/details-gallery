import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Early uploads',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#78d89e',
  cardSummary: 'A video starts uploading the moment it is added, so by the time its caption is written there is little or nothing left to wait for.',
  description:
    'A form that sends everything at the end makes people wait twice: once while they write, though nobody notices that one, and again after Post, watching a bar. The writing was time the upload could have used. Start it as soon as the file is added, and the wait after Post shrinks to whatever is left, often nothing. A failure also shows up while the person is still there to deal with it, instead of after they think they are done. Instagram did this with photos in 2011, and one of its founders called it worth doing even though the data is thrown away when someone cancels. That is the price: files nobody posts have been sent and stored, so stop the upload when the file is removed, delete the copy on the server, and clear out what is left over on a schedule. The file also leaves the device before anyone presses Post, so show that it is uploading. Upload tools disagree on the default: FilePond and Dropzone start at once, and Uppy waits for a button unless told otherwise. Wait for Post, or ask, when the file is private enough that sending it early would surprise someone, or when the person is saving data. A page can read that setting in Chrome and Edge, but not in Safari or Firefox. The video here is drawn and its upload is a timer, so nothing leaves this page.',
  seoDescription:
    'Add a video, write a caption, press Post. One card starts the upload at Post and makes you wait; the other started when you added the file and is already done.',
  keywords: [
    'upload on file select',
    'background upload',
    'perceived performance',
    'upload progress UX',
    'direct upload',
    'file upload form',
    'UI micro-interactions',
  ],
  doRule:
    'Start the upload when the file is picked, dropped or pasted. Show progress, Remove and Try again on the file. At Post, send only the uploaded file’s id, or say you are waiting for the rest and post when it lands.',
  dontRule:
    'Leave strays: Remove must abort the request and delete the server’s copy, and a scheduled job must clear files never posted. Don’t send early when the file is private, such as an ID, or when navigator.connection?.saveData is true.',
  principles: [
    {
      slug: 'occupied-time',
      how: 'The upload takes just as long in both cards, but in With most of it passes while there is a caption to write.',
    },
  ],
  a11y: {
    keyboard: [
      'Everything is a button or a text box, in reading order. Adding the video moves focus to the caption, removing it moves focus back to Add a video, and Try again moves focus to the caption, or to Post when the post is already waiting.',
      'Post stays focusable while it waits, marked aria-disabled, and ignores more presses. Once the post is up, focus moves to its heading.',
    ],
    pointerAndTouch: [
      'Add a video is 64 px tall. Post, Try again and Remove look smaller but have a 44 px hit area.',
      'The caption is set in 16 px, so phones do not zoom in on it.',
      'Post in both adds the video, types the same caption and presses Post in each window, for anyone who would rather watch.',
    ],
    screenReader: [
      'Adding, finishing, failing and posting are each announced once, politely. The percentage is not announced as it climbs: it is a progress bar, there to be read when wanted.',
      'Pressing Post early says that the post is waiting for the video and about how long. The failure is in words beside the file as well as in red.',
      'The two lanes that show writing and uploading are hidden from screen readers. The result line says the same in words.',
    ],
    motion:
      'The bars and clocks show real progress, so they keep moving under prefers-reduced-motion, but in steps of one second.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

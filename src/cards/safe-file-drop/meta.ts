import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Safe file drop',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#e4115b',
  cardSummary: 'A file dropped just outside the drop zone is caught, instead of the browser opening it over the form you filled in.',
  description:
    'A drop zone looks like the target, but the browser decides what happens to a file let go anywhere else on the page. Miss the dashed box by a few pixels and, as MDN warns, the browser may handle the file itself: it opens an image or a PDF in the tab, in place of the form, or downloads it. Going back may load the form again empty, with everything typed in it gone. The fix is a few lines. While a drag carries files, cancel dragover and drop for the whole window, not only for the zone. Then choose what a near miss means, and here teams differ. One way makes the whole form the target while a file is over it and attaches the file wherever it lands, as the With card does. MDN’s own example refuses it instead, setting dropEffect to none outside the zone, so the pointer shows the file cannot go there. Either way the form stays. Drags of text and links are left alone, so they still work in fields.',
  seoDescription:
    'Drag a receipt onto an expense form and miss the drop zone by a few pixels. One form is replaced by the opened file; the other catches it and keeps what you typed.',
  keywords: [
    'file drop zone',
    'drag and drop file upload',
    'browser opens dropped file',
    'dragover preventDefault',
    'dropEffect none',
    'full window drop overlay',
    'UI micro-interactions',
  ],
  doRule:
    'While a drag carries files (dataTransfer.types includes "Files"), call preventDefault() on dragover and drop for the whole window. Attach a drop anywhere on the form to its zone, or set dropEffect to "none" outside it.',
  dontRule:
    'Cancel dragover and drop on the drop zone alone. A file let go a few pixels outside it makes the browser open the file in place of the page, or download it.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'Missing a box by a few pixels is the smallest slip anyone can make on this form, and left alone it has the highest price.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to Choose file in either card and press Enter or Space to open the file picker. A picked file is attached the same way in both, so nobody has to drag.',
      'Drop a file just outside, under the cards, drags a drawn receipt into both forms and lets go 18 px below each drop zone. Reset both brings back the typed draft.',
      'In the Without card, Back returns from the opened file to the form, with focus on Merchant. Remove takes an attached file off and moves focus to Choose file.',
    ],
    pointerAndTouch: [
      'Drag a file from your computer onto either form. Let go inside the dashed box and both attach it. Let go just outside it and Without shows the file opened in place of the form, while With attaches it.',
      'The card cannot let the browser really leave this page, so both forms cancel the drop and Without draws what the browser would do. A file the browser cannot show, such as a spreadsheet, is downloaded instead, and Without says so.',
      'Phones rarely drag files from other apps, so on a touch screen Choose file and the tray show the same difference.',
      'Drags of text or links carry no files, and both forms leave them to the browser.',
    ],
    screenReader: [
      'Each drop zone is a group named Receipt, holding Choose file, or the attached file’s name and size with a Remove button named for the file. The opened file in Without is a region named for the file, and the form behind it is inert.',
      'What happened is announced once, politely, such as “Caught receipt.pdf 18 px below the box and attached it.” The tray’s drop is announced once for both cards.',
      'The With overlay that reads Drop to attach the receipt is hidden from screen readers, since it shows only during a drag with a pointer.',
    ],
    motion:
      'The overlay and the opened file fade in, and the tray’s file glides to where it is let go. Under prefers-reduced-motion they appear at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};

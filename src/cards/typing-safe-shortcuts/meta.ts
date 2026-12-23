import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Typing-safe shortcuts',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#7d4dd2',
  cardSummary: 'Single-key shortcuts stay quiet while someone is typing, so a reply never archives the inbox.',
  description:
    'Mail, photo and task apps give common actions a single letter: in Gmail, E archives and S stars. The listener for them usually sits on the whole page, and it hears the letters of a reply too, so typing “See you there” stars one message and archives four. A careful listener asks where the key press is going first. If that is an input, a text area, a select or editable text, the letter is only a letter. It also leaves alone a press with Ctrl, Alt or Cmd, which belongs to the browser or the system, the repeats of a held key, and the letters of a word still being composed in an input method. Inside a web component the page sees the component as the target, not the field in it, so ask event.composedPath()[0], which reaches into any shadow root that is not closed. Libraries differ here: hotkeys-js, tinykeys and react-hotkeys-hook all skip fields by default, but tinykeys goes by event.target and misses a field inside a component. Skipping fields is not the whole job. Some speech software turns whatever it hears into key presses, so WCAG 2.1.4 asks that single-character shortcuts can be turned off, changed to include a key such as Ctrl, or work only while their own control has focus. Teams differ on the starting point: Gmail’s work only once they are turned on in its settings, and GitHub’s are on until you turn them off.',
  seoDescription:
    'Type “See you there” into two mail replies with E and S as shortcuts. One archives the whole inbox as you type; the other treats the letters as letters.',
  keywords: [
    'keyboard shortcuts while typing',
    'single-key shortcuts',
    'WCAG 2.1.4',
    'character key shortcuts',
    'composedPath shadow DOM',
    'isContentEditable keydown',
    'hotkeys input focus',
  ],
  doRule:
    'Before a single-key shortcut runs, return if composedPath()[0] is an input that takes text, a textarea, a select or isContentEditable, or if ctrlKey, altKey, metaKey, repeat or isComposing is set. Add a setting that turns these shortcuts off.',
  dontRule:
    'Match event.key in a keydown listener on document and act at once. Letters typed into a reply then archive, star or delete, and testing event.target alone misses a field inside a web component.',
  a11y: {
    keyboard: [
      'Tab goes to Archive, Star, the inbox and then the reply. In the inbox the arrow keys, Home and End choose a message, E archives it and S stars it. Enter in the reply sends it, and nothing leaves the page.',
      'The card listens inside each window and never on the page, so E and S do nothing until focus is in one of them. An app would listen on the page and make the same check.',
      'Single-key shortcuts, under the pair, turns them off in both cards. In an app that is a setting, as WCAG 2.1.4 asks. Archive and Star are buttons too, so nothing needs the keys.',
      'In Without, holding E keeps archiving and Ctrl+S stars a message. With ignores both.',
    ],
    pointerAndTouch: [
      'Click a message to choose it and to bring focus to the inbox. Messages are 44 px tall, the reply is 48 px tall with 16 px text so phones do not zoom in, and the buttons have 44 px hit areas.',
      'Many phone keyboards do not say which letter was pressed, so Without may behave on a phone. Type it for me sends the same key presses to both replies there.',
    ],
    screenReader: [
      'The inbox is a labelled listbox, and a starred message says so. Archive and Star name their keys with aria-keyshortcuts while the shortcuts are on.',
      'What typing did is announced once, politely, after a pause: “Typing the reply archived 4 messages and starred 1.” A message archived or starred on purpose is announced by its sender.',
    ],
    motion:
      'When a message leaves, the ones under it slide up over 200 ms. Under prefers-reduced-motion they move at once, and the tray types at the same pace.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

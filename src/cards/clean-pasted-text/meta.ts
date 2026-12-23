import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Clean pasted text',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#cf99e5',
  cardSummary:
    'Text pasted from a web page keeps its bold, links and lists, and drops its fonts, sizes, colours and highlights, so it matches the message around it.',
  description:
    'Text copied from a web page brings more than its words. Chrome writes the page’s font, size, colours and background into the copy, and a plain contenteditable field takes them all. The message ends up in three fonts with a cream block in the middle, and whatever is typed next carries on in the recipe’s style. The bold, the links and the lists say something. The rest is how another site looks. So handle the paste event, parse its text/html with DOMParser, and build new paragraphs, lists, bold, italics and links from what you find. A document parsed that way runs no script and loads no image. Building from a short list of allowed tags is also what keeps the field safe: an onerror, a style sheet or a javascript: link is never made, where a list of things to remove always misses one. Read bold from font-weight as well as from the tag, because many pages set it on a span, and Google Docs wraps a whole copy in a b tag that says font-weight: normal. Text put in by a script is not on the browser’s undo list, so Ctrl+Z skips it unless you keep a history of your own, as this card does, or use an editor library. Libraries differ, so paste into yours and look. With their starter settings, Tiptap 3, Lexical and ProseMirror’s basic schema dropped the font, size and colours in our test and kept the bold and the link. Quill 2 kept the text colour and the background, until its formats option left them out. Plain text is a choice for the person, not the default: Ctrl+Shift+V, or Cmd+Shift+V in Chrome on a Mac, hands the field only the words, and that should go on working. Keeping the source’s look is right where the look is part of the work, as in a word processor or a page builder. Google Docs keeps it, with Paste without formatting beside it. Word for Windows did too until 2024, when it began to merge what comes from other programs: bold and italics stay, most of the rest goes, and Keep Source Formatting is still there to choose. In a message, a note, a comment or a product description, the app decides the look.',
  seoDescription:
    'Paste a piece of a recipe page into two messages. One takes on its fonts, sizes and cream background; the other keeps only the bold, the link and the list.',
  keywords: [
    'paste without formatting',
    'contenteditable paste',
    'sanitize pasted HTML',
    'clipboard text/html',
    'rich text editor paste',
    'DOMParser allow list',
    'message composer UX',
  ],
  doRule:
    'On paste, call preventDefault, parse text/html with DOMParser and rebuild it from an allow list: paragraphs, lists, bold, italics, and http, https or mailto links. Carry over no style, class or image. Keep undo working.',
  dontRule:
    'Let a contenteditable take a paste as it comes, with the page’s fonts, sizes, colours and highlights, put clipboard HTML in with innerHTML, or cut every paste to plain text and lose its links.',
  a11y: {
    keyboard: [
      'Ctrl+V pastes and Ctrl+Shift+V pastes plain text, with Cmd on a Mac. Ctrl+Z takes back one paste, or one run of typing, in the field it is pressed in, and Ctrl+Shift+Z or Ctrl+Y brings it back.',
      'Tab leaves the field, and does not stop at the links inside it.',
    ],
    pointerAndTouch: [
      'Paste into both puts the recipe in without touching your clipboard. The recipe can also be selected and copied, or dragged into either message, and text dropped in goes through the same steps as a paste.',
      'The field uses 16 px text, so phones do not zoom in on it. The tray buttons and the switch have 44 px hit areas.',
    ],
    screenReader: [
      'Each field is a contenteditable with role="textbox", aria-multiline="true" and the name Message to Priya. Because lists and links are rebuilt as real ones, a screen reader can still tell them from the text around them.',
      'What a paste brought, kept and dropped is announced once, politely, and so is an undo. The counts are plain text, not live regions.',
      'Pasted colours are chosen for another page’s background, so they can leave text too faint to read. The message’s own colours keep its contrast, and its text size still follows the reader’s settings.',
    ],
    motion: 'Nothing moves. Under prefers-reduced-motion the page jumps to the pair instead of scrolling.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

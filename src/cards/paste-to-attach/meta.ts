import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Paste to attach',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#935ba0',
  cardSummary:
    'A screenshot pasted into a message attaches to it, the way a chosen file does, instead of the paste doing nothing.',
  description:
    'Taking a screenshot often leaves it on the clipboard and nowhere else, so the next thing people press is Ctrl+V. A plain text box can only take text, so nothing happens and nothing says why. The way in is then to save the picture, press Attach and find it among the files. The browser does hand the picture over: the paste event carries it in clipboardData.files, and the page only has to pick it up. The care goes into what else a clipboard holds. Excel for Windows stores a picture of the copied cells beside their text, so a box that takes any picture turns a table into an image nobody can edit. The rule here is that text wins: if there is any text/plain, the browser pastes it as always and the picture is left out. A picture copied from a web page brings HTML but no plain text, so it still attaches. A file copied in a file manager can bring its own name as text, so a name alone does not count. Teams could settle a mixed paste the other way, or ask each time, and a drawing tool might. In a message, the words are what was copied. Everything a file picker would refuse is refused here too, with the reason: a kind the box does not take, a file over the limit, one picture too many.',
  seoDescription:
    'Paste a screenshot into two message boxes. One ignores it, so you save the file and go looking for it; the other attaches it with a thumbnail, in one step.',
  keywords: [
    'paste image to upload',
    'clipboardData files',
    'paste screenshot into textarea',
    'paste event image',
    'attach from clipboard',
    'excel paste as image',
    'message composer UX',
  ],
  doRule:
    'On paste, if clipboardData.files holds an image and getData("text/plain") is empty, call preventDefault(), run the file picker’s type and size checks, and attach it with a thumbnail and Remove. Keep the Attach button.',
  dontRule:
    'Leave a pasted image ignored, or attach every image a paste holds: cells copied from Excel bring a picture of themselves, so the person’s text would arrive as a screenshot.',
  principles: [
    {
      slug: 'consistency',
      how: 'Ctrl+V already takes a picture in email, documents and chat apps, so a message box that ignores it seems broken, not simple.',
    },
  ],
  a11y: {
    keyboard: [
      'Paste is a keyboard action already: Ctrl+V, or Cmd+V on a Mac. In With it works from the box and from the buttons round it, and focus stays where it was.',
      'The Attach button stays, since paste is an extra way in and not everyone knows it is there. It opens a list drawn for this card. Tab moves through it, Enter chooses, and Escape closes it and goes back to Attach.',
      'Remove moves focus to the next picture’s Remove button, or to Attach when none is left.',
    ],
    pointerAndTouch: [
      'Paste a screenshot, under the cards, pastes a drawn picture into both without reading or changing your clipboard. A picture you paste yourself is shown from memory, sent nowhere, and let go when you remove it, press Send, reset, or leave the page.',
      'A phone’s own Paste command fires the same event. Whether it is offered for a picture is up to the phone and its browser, so keep the Attach button.',
      'SVG is refused. A browser runs no scripts in an SVG shown as an image, but the same file opened by itself can run them, so take it only if your server cleans it.',
    ],
    screenReader: [
      'What a paste did is announced politely: what was attached and in how many steps, or why nothing was. The tray’s paste is announced once for both cards.',
      'The pictures are a list named Attached pictures. Each gives its name and size, and its Remove button is named for the file. The thumbnail has no text of its own, so a real app should let people describe the picture.',
      'Browsers call every pasted screenshot image.png, so each gets a number here, and no two Remove buttons sound alike.',
    ],
    motion: 'Nothing moves.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};

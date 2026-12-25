import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Natural sorting',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#db8d06',
  cardSummary: 'Sorting A to Z puts Lesson 2 before Lesson 10, because a run of digits is compared as one number.',
  description:
    'A course has twelve lessons, and its list is sorted A to Z with localeCompare, the usual way to sort text. That compares names one character at a time, so at the 1 of “Lesson 10” and the 2 of “Lesson 2” it has its answer, and Lessons 10, 11 and 12 land between Lesson 1 and Lesson 2. The same happens to file9.png and file10.png, invoice numbers and chapters. A plain sort() with no compare function is worse still: it compares UTF-16 code units, so A to Z come before a to z, and “Émile” comes after both “Zoe” and “apple”. People read a run of digits as one number, and so do the file managers in Windows and macOS. Intl.Collator does it with numeric: true, which MDN describes as “1” < “2” < “10”. Create the collator once and pass its compare to sort(): it is bound to the collator, and MDN recommends a collator over localeCompare when sorting large arrays. Many snippets add sensitivity: "base" as well, but that setting is meant for searching. In a sort it makes “report” and “Report” equal, so their order is left to where they started; the default keeps them apart. Natural sorting is for names with numbers in them. Prices, sizes and dates sort by their value, not their text, and a natural sort puts 1.10 after 1.5, right for a version and wrong for an amount. A list sorted on the server needs the same rule in its database.',
  seoDescription:
    'Sort twelve lessons A to Z. One list puts Lesson 10, 11 and 12 before Lesson 2; the other compares numbers as numbers with Intl.Collator and numeric: true.',
  keywords: [
    'natural sort',
    'natural sort order javascript',
    'Intl.Collator numeric',
    'localeCompare numeric',
    'sort strings with numbers',
    'alphanumeric sorting',
    'UI micro-interactions',
  ],
  doRule:
    'Sort names that contain numbers with one collator made once: new Intl.Collator(undefined, { numeric: true }), then list.sort(collator.compare). Lesson 2 then comes before Lesson 10, and accents and capitals sit with their letters.',
  dontRule:
    'Sort names with sort() or a.localeCompare(b) without numeric: true, so Lesson 10 lands between Lesson 1 and Lesson 2, and do not make a new collator inside the compare function.',
  principles: [
    {
      slug: 'real-world-match',
      how: 'To the computer “Lesson 10” is a row of characters and to a person it is the tenth lesson, and people look for it where the tenth one goes.',
    },
  ],
  a11y: {
    keyboard: [
      'Sort A to Z is a button in each list, and Add to both is a form: Enter in its field adds the lesson, as the Add button does. Reset both puts both lists back in the order the lessons were added.',
      'Where the cards sit side by side, each list scrolls inside its card and takes focus with Tab, so the arrow keys scroll it. Sorting scrolls a list to its top, and adding a lesson scrolls it to the row where the lesson landed.',
    ],
    pointerAndTouch: [
      'Sort A to Z is 40 px tall, with its press area stretched to 44 px. The field in the tray has a 44 px press area too, and 16 px text, so a phone does not zoom in when it takes focus.',
      'The rows are not controls. A row out of reading order is tinted and carries the words Out of order, so the mark does not rest on colour alone. A lesson just added carries the word New.',
    ],
    screenReader: [
      'Each list is an ordered list named for the course, so a screen reader says how many lessons it holds and which number each one is. The Out of order and New tags are part of the row’s text.',
      'Sorting announces its result once, politely: either that every lesson is in reading order or which lessons are not. Adding a lesson announces where it landed in each list.',
      'With Show the numbers on, each run of digits in the With list is drawn as one chip, to show it is compared as one number. The chips change nothing that is read out.',
    ],
    motion: 'Rows slide to their new places as a list is sorted, over 320 ms. Under prefers-reduced-motion they move at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};

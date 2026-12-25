import type { CardMeta } from '@/cards/types';

type Rule = Pick<CardMeta, 'title' | 'group' | 'doRule' | 'dontRule'>;

/** Rules the skill gives without a card to try. Each stands in the group of what is being built, where an agent looks. */
export const RULES: readonly Rule[] = [
  {
    title: 'IME-safe Enter',
    group: 'Forms and fields',
    doRule:
      'Ignore an Enter that has isComposing set, or keyCode 229, and in Safari one that arrives just after compositionend. That Enter confirms a word; send on the next one.',
    dontRule:
      'Send on every Enter keydown. The Enter that confirms a word in an input method sends half a message, and the word can land in the box again after it has gone.',
  },
  {
    title: 'One name field',
    group: 'Forms and fields',
    doRule:
      'Ask for the name in one field labelled Full name, with autocomplete="name", and save it as written, one word or many. If you need a name to greet people by, ask for it separately.',
    dontRule:
      'Require a first name and a last name, so a person with one name is turned away or types it twice, and a family name that comes first is printed last.',
  },
  {
    title: 'Scroll-safe numbers',
    group: 'Forms and fields',
    doRule:
      'Leave the wheel to scrolling. Use a text field with inputmode="numeric" for numbers people type, as GOV.UK does, or stop a number field taking the wheel, and keep the arrow keys for stepping.',
    dontRule:
      'Let a focused number field or a custom stepper change its value on the wheel, so scrolling past it changes what someone typed.',
  },
  {
    title: 'Focus return',
    group: 'Dialogs, menus and popovers',
    doRule:
      'Move focus into a dialog when it opens, keep Tab inside it if it is modal, and send focus back to the control that opened it when it closes. If that control is gone, move focus to the next row, the previous one, or the list’s heading.',
    dontRule:
      'Remove a dialog that holds focus without saying where focus goes next. Focus falls to the page and the person has to find their place again.',
  },
  {
    title: 'Timeout warnings',
    group: 'Loading, saving and status',
    doRule:
      'Warn people a few minutes before a session ends, with the time left and a Stay signed in button, and give them at least 20 seconds to press it. If it ends anyway, keep what they typed and put it back after they sign in.',
    dontRule: 'End a session without warning, or let it throw away what someone has typed but not yet sent.',
  },
  {
    title: 'One-time codes',
    group: 'Forms and fields',
    doRule:
      'Use one input with type="text" and autocomplete="one-time-code". One plain field is enough; it needs no boxes. For a code of digits, add inputmode="numeric" and take the first run of digits as long as the code from whatever is pasted, spaces and dashes in it allowed.',
    dontRule:
      'Split the code across six one-character inputs, or set maxlength on the single input, which cuts a pasted message short before the digits can be picked out.',
  },
  {
    title: 'Typing-safe shortcuts',
    group: 'Buttons and actions',
    doRule:
      'Before a single-key shortcut runs, return if composedPath()[0] is an input that takes text, a textarea, a select or isContentEditable, or if ctrlKey, altKey, metaKey, repeat or isComposing is set. A field in a closed shadow root cannot be seen from outside, so its component has to stop those key presses itself. Add a setting that turns these shortcuts off.',
    dontRule:
      'Match event.key in a keydown listener on document and act at once. Letters typed into a reply then archive, star or delete, and testing event.target alone misses a field inside a web component.',
  },
  {
    title: 'Layered Escape',
    group: 'Dialogs, menus and popovers',
    doRule:
      'Close one layer per Escape, the newest first. showModal() with popover="auto" does it for you, except that a held key closes the next layer too: call preventDefault() on an Escape keydown with event.repeat set. For hand-built layers, keep one stack and one Escape listener that ignores repeats; a hand-built menu in a native dialog must call preventDefault() on that keydown.',
    dontRule:
      'Give each menu and dialog its own Escape listener on document, so one press closes them all, or rely on stopPropagation() to keep a native dialog open.',
  },
  {
    title: 'Resting pointer',
    group: 'Dialogs, menus and popovers',
    doRule:
      'Move a menu’s highlight on pointermove, and only once the pointer is a few pixels, in any direction, from where the pointer lay when the menu opened, the query changed or an arrow key was pressed.',
    dontRule:
      'Set the active row from mouseenter, pointerenter or a :hover style. Rows that open, re-rank or scroll under a still pointer set them off, so Enter runs a command nobody chose.',
  },
  {
    title: 'Keyboard reordering',
    group: 'Pages, lists and search',
    doRule:
      'Give every draggable item a Move button with Move up, Move down, Move to top and Move to bottom. Let its handle pick it up with Space or Enter, carry it with the arrow keys and drop it with Space or Enter, and say its new position aloud after every move.',
    dontRule:
      'Make dragging the only way to reorder, or move an item without saying where it went. Don’t rebuild the list while a moved item has focus either: focus falls to the page.',
  },
  {
    title: 'Follow new messages',
    group: 'Pages, lists and search',
    doRule:
      'Before a chat or log grows, check whether the reader is within about 24 px of the bottom. If so, set scrollTop to the new end; if not, stay and show “Jump to latest” with a count. Catch growth in place with a ResizeObserver.',
    dontRule:
      'Set scrollTop or call scrollIntoView on every new message or streamed token, measure the distance after the new line is in, or take the app’s own scrolling for the reader’s.',
  },
  {
    title: 'Edge scrolling',
    group: 'Pages, lists and search',
    doRule:
      'In a drag built on pointer events, scroll the list from a requestAnimationFrame loop while the pointer is within about 40 px of its edge, faster nearer the edge and by elapsed time. Recompute the drop place each frame, and stop on drop, Escape, pointercancel or the list’s end.',
    dontRule:
      'Scroll only from pointermove, which stops when the hand holds still, or count on the browser: it may scroll for native HTML drag and drop, never for pointer events.',
  },
  {
    title: 'Shift-click ranges',
    group: 'Pages, lists and search',
    doRule:
      'Stretch each row’s checkbox over the row. On Shift-click or Shift+Space, give every row from the last one clicked without Shift to this one the start row’s state, in screen order. A second one replaces that range. Announce the count.',
    dontRule:
      'Keep the start as an index, which a sort or filter makes wrong, rely on a <label>, where Firefox ignores a Shift-click, or read Shift only from the click: Firefox leaves it off the click Space makes, so read it on keydown.',
  },
  {
    title: 'Calm frequent actions',
    group: 'Motion',
    doRule:
      'Let motion fade with repetition: full the first time, quicker when it comes again soon, then none. Show a menu people use many times in a row, or open with a key, with no animation. If closing needs softening, fade it for about 100 ms with pointer-events: none.',
    dontRule:
      'Keep a library’s default enter and exit animation, such as animate-in and animate-out, on a menu used all day. At 300 ms in and 200 ms out, 200 uses cost 100 seconds.',
  },
  {
    title: 'Why it matched',
    group: 'Pages, lists and search',
    doRule:
      'In search results and suggestions, mark the letters that matched what was typed with <mark> or a heavier weight, wherever they stand in the name.',
    dontRule: 'List the results plain, so people hunt for their own letters to see why each one is there.',
  },
  {
    title: 'Numbers in groups',
    group: 'Pages, lists and search',
    doRule:
      'Show a long reference, card or account number in groups of three or four, spaced with CSS margins so that a copy has no spaces in it. Accept the spaces when someone types it back.',
    dontRule: 'Print twelve digits in one run, which people lose their place in when they read it out or check it.',
  },
  {
    title: 'Steady caret',
    group: 'Forms and fields',
    doRule:
      'Count the digits before the caret, reformat, then put the caret after the same number of digits. Let Backspace and Delete next to a separator remove the digit beyond it.',
    dontRule:
      'Write the reformatted value back and leave the caret wherever the browser puts it, which is the end, or let Backspace delete a separator that formatting puts straight back.',
  },
  {
    title: 'Paste to attach',
    group: 'Forms and fields',
    doRule:
      'On paste, if clipboardData.files holds an image and getData("text/plain") is empty, call preventDefault(), run the file picker’s type and size checks, and attach it with a thumbnail and Remove. Keep the Attach button.',
    dontRule:
      'Leave a pasted image ignored, or attach every image a paste holds: cells copied from Excel bring a picture of themselves, so the person’s text would arrive as a screenshot.',
  },
  {
    title: 'Scroll edge shadows',
    group: 'Pages, lists and search',
    doRule:
      'Shade each edge of a sideways-scrolling row or table while more lies past it, and drop the shade at that end: use animation-timeline: scroll(), or on scroll and resize compare scrollLeft, clientWidth and scrollWidth.',
    dontRule:
      'Hide the scrollbar on a chip row, carousel or wide table and leave nothing at its edges, so a row that ends in the gap between two items looks complete.',
  },
  {
    title: 'Fast starts',
    group: 'Motion',
    doRule:
      'Give whatever arrives or answers a press an ease-out that starts at full speed, such as cubic-bezier(0.22, 1, 0.36, 1). A panel opens in about 300 ms and closes in 200. Keep ease-in-out for things that move between two places on screen.',
    dontRule:
      'Use ease-in, or one ease-in-out for everything: the first moments then show almost nothing. Tailwind’s transition classes start slowly too unless you add ease-out. Don’t stretch the time to show off the curve.',
  },
  {
    title: 'Snap into line',
    group: 'Pages, lists and search',
    doRule:
      'On pointermove, round what is dragged to the nearest step (15 minutes in a calendar) or to a neighbour’s edge within 8 to 16 px, and draw it there. Skip the rounding while Shift is held. Arrow keys move by the same steps.',
    dontRule:
      'Set the position straight from clientY, so an event starts at 10:07. Don’t snap only on pointerup, when the jump is a surprise, or snap a colour or a volume, where the values in between are wanted.',
  },
  {
    title: 'Recent first',
    group: 'Forms and fields',
    doRule:
      'Above a long list of choices in a select, combobox or menu, show the 3 to 5 this person picked last, newest first, under a Recent heading, and keep them in the full list below. Save them per field in localStorage or with the account, and set the order when the list opens.',
    dontRule:
      'Make people find the same choice in a long list every time. Do not sort the whole list by use, take recent choices out of their usual place, reorder a list while it is open, or show private choices on a shared device.',
  },
  {
    title: 'Icons on the first line',
    group: 'Pages, lists and search',
    doRule:
      'Beside text that can wrap or has a second line, set the row to align-items: flex-start and wrap the icon, checkbox or chevron in a box with display: flex, align-items: center, height: 1lh, flex: none and the title’s font size and line height. Put text of two sizes on align-items: baseline.',
    dontRule:
      'Centre an icon on a whole block with align-items: center, so it drifts off its title as the text grows, or fix it with margin-top: 2px, which is wrong at the next text size. Check with the longest text, not only with one line.',
  },
  {
    title: 'Even button ends',
    group: 'Buttons and actions',
    doRule:
      'On a button with an icon and a label, make the padding on the icon’s side about 4 px less than on the label’s, with padding-inline-start or padding-inline-end. The icon brings blank space of its own.',
    dontRule: 'Give both ends the same padding, which looks wider beside the icon, or cut it at both ends because there is an icon.',
  },
];

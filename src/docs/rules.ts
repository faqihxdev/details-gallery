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
      'Move focus into a dialog when it opens, keep Tab inside it, and send focus back to the control that opened it when it closes. If that control is gone, move focus to the next row, the previous one, or the list’s heading.',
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
];

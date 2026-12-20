import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'literal-usernames',
  title: 'Literal usernames',
  medium: 'Username, email and code fields',
  category: 'Forms',
  family: 'Intent',
  colour: '#2b9a3e',
  cardSummary:
    'A username field tells the phone keyboard not to capitalise or correct it, so jdoe is sent as jdoe and not as Joe.',
  description:
    'A phone keyboard treats a text field as prose. In Safari and Chrome it starts the field on a capital, and it swaps a word it does not know for one it does when you press space or Go. In a username that turns jdoe into Jdoe, and then into Joe, and the sign-in fails for a name the person never typed. They often do not see why, since the change happens as they press the key. A field with type="email", "url" or "password" is left alone already, so the trouble is in the plain text fields: Username or email, a username, a gift card or Wi-Fi code. WordPress’s Username or Email Address field was capitalised on Android until a 2017 ticket, #42886, switched it off. In 2020 Auth0’s new login page was reported for capitalising and correcting email addresses: its field was type="text" with inputmode="email", which on an iPhone changes the keys but not the corrections. Two attributes fix it, autocapitalize="none" and autocorrect="off". Safari on the iPhone has long honoured autocorrect="off", and Firefox and Chrome took it up in 2025 and 2026. spellcheck="false" removes the red underline and, on an iPhone, curly quotes, but leaves autocorrect on, and autocomplete="username" does neither. Safari does switch both off by itself in a form it takes for a login, so some teams rely on that. It goes by the field type and the form’s address, so a username field in a form whose address does not say login is left as prose. Some servers also lower-case usernames before they look them up, which hides the capital but not the corrected word.',
  seoDescription:
    'Type jdoe on a drawn phone keyboard that capitalises and autocorrects it to Joe, then into a field with autocapitalize="none" and autocorrect="off" that signs in.',
  keywords: [
    'autocapitalize none',
    'autocorrect off',
    'username field mobile',
    'login form autocorrect',
    'spellcheck false',
    'autocomplete username',
    'form design UX',
  ],
  doRule:
    'Give username, code and any text field for an email address autocapitalize="none", autocorrect="off" and spellcheck="false", with autocomplete="username" or "email". Use type="email" where only an email address is allowed.',
  dontRule:
    'Leave a username or code field as a plain text field, so the phone capitalises its first letter and corrects it into a word, and the sign-in fails for something the person never typed.',
  a11y: {
    keyboard: [
      'Typing in either field stands in for a phone keyboard: in Without the first letter becomes a capital and space or Enter corrects a word the keyboard does not know. Enter presses Sign in.',
      'Your own keyboard types in both fields. The drawn keyboard is a picture for the pointer and is hidden from screen readers; it lights up the key you press.',
    ],
    pointerAndTouch: [
      'The drawn keys type when released, without moving focus, so a scroll that starts on them types nothing. Shift on the drawn keyboard cancels the capital Without is about to add, as it does on a phone.',
      'On a phone your own keyboard types into the fields, and the card steps aside: the fields carry the real settings, so Without is capitalised and corrected by your keyboard, not the card. The drawn keys and the tray still use the card’s keyboard. The field is 48 px tall with 16 px text so phones do not zoom in, and Sign in and the tray buttons have 44 px hit areas.',
    ],
    screenReader: [
      'Each field has a real label, Username. A correction is announced once, politely, such as Corrected Jdoe to Joe, and so is the result of Sign in.',
      'Type jdoe for me reads out what both cards did. The counts, the meter and the hint are plain text, not live regions.',
    ],
    motion:
      'A drawn key dips by a pixel when pressed. Under prefers-reduced-motion it only changes colour, and the tray types at the same pace.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};

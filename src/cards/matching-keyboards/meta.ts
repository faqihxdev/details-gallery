import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Matching keyboards',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#ff8892',
  cardSummary:
    'Each field asks the phone for the keyboard that suits it: big number keys for an amount, a phone pad for a number, and @ beside space for an email.',
  description:
    'A phone opens its letter keyboard for any field that does not say what it takes. For an amount, a PIN or a phone number that is one tap to switch keys before the first digit, and then ten narrow keys in a row where a keypad has three wide ones. An email address needs a switch to reach the @ and another to come back. One attribute per field picks the right keyboard. inputmode="decimal" is a number keypad with the decimal separator of the phone’s region, a full stop or a comma, so accept both. inputmode="numeric" is digits only, for a PIN, a code or a card number. type="tel" is a phone keypad with + * and #. type="email" and type="url" keep the letters and bring @ or / to the front, and the browser checks the format too. Baymard’s study of mobile sites found that 61% do not use the correct keyboard layout for one or more fields, and that it causes accidental typos. type="number" also brings up number keys, but it is for amounts you step up and down. HTML says it is not appropriate for a card number or a postal code, which are only made of digits. GOV.UK stopped using it in 2020, because Chrome silently drops letters typed into it and a scroll can change the value. inputmode changes the keys and nothing else, so the form still has to check what was typed. Phones differ on the minus sign. The iPhone’s decimal keypad came without one, and the WebKit report about it, 193825, is still open. MDN says other phones may or may not have one. GOV.UK leaves inputmode off a field that can go below zero. Teams also differ on card numbers and codes: some use type="tel" for its large keys, and MDN suggests either, but inputmode="numeric" says what the field is. A code that can hold letters, such as a UK postcode, needs the letter keyboard.',
  seoDescription:
    'Fill in an amount, a phone number and an email on a drawn phone keyboard that always opens on letters, then on one that opens the right keys for each field.',
  keywords: [
    'inputmode decimal',
    'inputmode numeric',
    'input type tel',
    'numeric keypad mobile web',
    'mobile form keyboard',
    'input type number alternative',
    'form design UX',
  ],
  doRule:
    'Give each field its phone keyboard: inputmode="decimal" for amounts, type="text" with inputmode="numeric" for PINs, codes and card numbers, type="tel", type="email" and type="url". Leave inputmode off where letters or a minus sign are allowed.',
  dontRule:
    'Leave a number, phone or email field as plain type="text", or use type="number" for a code or card number: it is not a quantity, letters vanish silently and a scroll can change it.',
  a11y: {
    keyboard: [
      'Tab moves between the fields, and each one opens its drawn keyboard. Your own keyboard types in them, and the drawn keys light up as a phone would need them, including the switch to numbers and back.',
      'Enter goes to the next field, as next does on a phone. Backspace counts as a tap. A character the drawn keyboard has no key for, such as a space on the phone keypad, is not counted.',
    ],
    pointerAndTouch: [
      'The drawn keys type into the tinted field when released, without moving focus, so a scroll that starts on them types nothing. The arrows above them move between fields, as they do on an iPhone, and are not counted as taps.',
      'On a phone, tapping a field opens your own keyboard, and the drawn one steps aside so there is only one. The fields carry the real attributes, so you get the letter keyboard in Without and the matching one in With. The card cannot see those taps, so it does not count them. The drawn keys work without tapping a field first.',
      'The fields are 44 px tall with 16 px text, so phones do not zoom in. The drawn keys are a little smaller than a phone’s own.',
    ],
    screenReader: [
      'Each field has a real label, and the same one in both cards. Entering a field announces which keyboard opened, once and politely. On a phone the card stays quiet, since the screen reader reads the real keyboard.',
      'Filling in the last field announces the taps and switches it took. Fill in both for me reads out the two counts together. The drawn keyboard and the attributes beside the fields are hidden from screen readers.',
    ],
    motion:
      'The keyboard changes at once, with no slide. A drawn key dips by a pixel when pressed, and under prefers-reduced-motion it only changes colour.',
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
};

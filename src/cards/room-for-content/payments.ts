export type Mode = 'loose' | 'plain';

export interface Payment {
  name: string;
  day: string;
  time: string;
  amount: string;
}

const pay = (day: string, name: string, time: string, amount: string): Payment => ({ name, day, time, amount });

export const PAYMENTS: readonly Payment[] = [
  pay('Today', 'Groceries', '6:12 pm', '$48.20'),
  pay('Today', 'Train ticket', '8:40 am', '$3.10'),
  pay('Today', 'Coffee', '8:31 am', '$5.50'),
  pay('Yesterday', 'Electricity', '7:05 pm', '$92.00'),
  pay('Yesterday', 'Book shop', '4:20 pm', '$21.90'),
  pay('Yesterday', 'Lunch', '12:48 pm', '$14.80'),
  pay('Yesterday', 'Bakery', '9:15 am', '$7.20'),
  pay('Sunday', 'Pharmacy', '5:30 pm', '$12.40'),
  pay('Sunday', 'Cinema', '3:10 pm', '$15.00'),
  pay('Sunday', 'Phone plan', '9:00 am', '$20.00'),
];

/** What Add puts in, one a press. */
export const EXTRAS: readonly Payment[] = [
  pay('Today', 'Taxi', '7:02 pm', '$11.30'),
  pay('Today', 'Ice cream', '7:26 pm', '$4.60'),
  pay('Today', 'Parking', '7:40 pm', '$6.00'),
];

export const TARGET = 'Pharmacy';

/** "2.6 screens of scrolling", or none at all. */
export function travelled(screens: number): string {
  const rounded = Math.round(screens * 10) / 10;
  if (rounded === 0) return 'without scrolling';
  return `after ${rounded} ${rounded === 1 ? 'screen' : 'screens'} of scrolling`;
}

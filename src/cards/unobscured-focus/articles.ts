export interface Article {
  id: string;
  title: string;
  line: string;
}

export const ARTICLES: readonly Article[] = [
  { id: 'plans', title: 'Plans and prices', line: 'What each plan includes' },
  { id: 'change', title: 'Change your plan', line: 'Upgrade or downgrade any time' },
  { id: 'card', title: 'Update your card', line: 'Swap the card we charge' },
  { id: 'invoices', title: 'Download invoices', line: 'PDFs for every payment' },
  { id: 'tax', title: 'Add a tax number', line: 'Shown on future invoices' },
  { id: 'refunds', title: 'Ask for a refund', line: 'Within 30 days of paying' },
  { id: 'seats', title: 'Add team seats', line: 'Billed from the day you add them' },
  { id: 'failed', title: 'A payment failed', line: 'What happens next' },
  { id: 'currency', title: 'Pay in your currency', line: 'Euros, pounds and dollars' },
  { id: 'cancel', title: 'Cancel your plan', line: 'Keep access to the end of the month' },
];

export const quoted = (name: string): string => `‘${name}’`;

/**
 * How much of a focused control a sticky bar covers. WCAG 2.4.11 fails only when it is
 * entirely hidden; 2.4.12 asks that no part is.
 */
export type Cover = 'clear' | 'part' | 'hidden';

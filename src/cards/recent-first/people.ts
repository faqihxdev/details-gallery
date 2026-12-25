/** How many of the people chosen last stand on top of the list. */
export const KEPT = 3;

export const TASKS = ['Fix login redirect', 'Update pricing page', 'Reply to Acme', 'Write release notes'] as const;

/** The team, in the order the list shows it: A to Z. */
export const PEOPLE = [
  'Aiko Tanaka',
  'Amara Okafor',
  'Ben Carter',
  'Bilal Hassan',
  'Carmen Ruiz',
  'Chen Wei',
  'Dana Levi',
  'Dmitri Volkov',
  'Elena Rossi',
  'Emeka Obi',
  'Farah Malik',
  'Felix Braun',
  'Grace Kim',
  'Hugo Laurent',
  'Ibrahim Diallo',
  'Ines Castro',
  'Jonas Berg',
  'Kavya Rao',
  'Leila Haddad',
  'Liam Murphy',
  'Maya Cohen',
  'Mei Lin',
  'Noah Fischer',
  'Nora Lind',
  'Omar Farouk',
  'Paolo Conti',
  'Quinn Parker',
  'Rafael Lima',
  'Rosa Marin',
  'Sofia Reyes',
  'Tariq Aziz',
  'Tessa Wolfe',
  'Uma Shah',
  'Victor Dumas',
  'Wanjiru Kamau',
  'Xavier Roy',
  'Yara Nasser',
  'Yuki Mori',
  'Zainab Bello',
  'Zoe Martin',
] as const;

export type Person = (typeof PEOPLE)[number];

/** Who the demo gives its tasks to: far enough down that the list has to be scrolled. */
export const DEMO_PERSON: Person = 'Hugo Laurent';

export const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

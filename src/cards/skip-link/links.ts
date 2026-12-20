export interface PageLink {
  id: string;
  name: string;
}

/** The links across the top of the course page, after the site's name. */
export const TOP_LINKS: readonly PageLink[] = [
  { id: 'courses', name: 'Courses' },
  { id: 'pricing', name: 'Pricing' },
  { id: 'sign-in', name: 'Sign in' },
];

/** The course menu down the side. Loops is the page you are on. */
export const SIDE_LINKS: readonly PageLink[] = [
  { id: 'overview', name: 'Overview' },
  { id: 'variables', name: 'Variables' },
  { id: 'functions', name: 'Functions' },
  { id: 'loops', name: 'Loops' },
  { id: 'lists', name: 'Lists' },
  { id: 'quiz', name: 'Quiz' },
  { id: 'forum', name: 'Forum' },
];

export const CURRENT = 'loops';

/** Every link a keyboard passes before the lesson: the site's name, the top links and the menu. */
export const MENU_COUNT = 1 + TOP_LINKS.length + SIDE_LINKS.length;

export const FIRST_CONTENT = 'Start the lesson';

export const quoted = (name: string): string => `‘${name}’`;

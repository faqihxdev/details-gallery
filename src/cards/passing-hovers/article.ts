/** A pointer that stays within REST_PX for REST_MS has stopped. These are hoverIntent's own numbers. */
export const REST_MS = 100;
export const REST_PX = 6;

/** How long a preview stays after the pointer leaves it and its link, the same in both windows. */
export const GRACE_MS = 300;

/** The gap between a link and its preview. */
export const GAP_PX = 8;

/** Each page's `extract` is its preview, kept to two lines so that a preview never reaches the last line of the article. */
export const PAGES = {
  'tide-pools': {
    title: 'Tide pools',
    extract: 'Pools of seawater left among the rocks when the tide goes out.',
    more: 'What lives in one has to put up with sun, rain and a sea that comes back twice a day.',
    icon: 'M1.5 6.2c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0c1.1-1.1 2.2-1.4 3.4-1M1.5 10.8c1.6-1.6 3.2-1.6 4.8 0s3.2 1.6 4.8 0c1.1-1.1 2.2-1.4 3.4-1',
  },
  'sea-urchins': {
    title: 'Sea urchins',
    extract: 'Round, spiny animals that graze on the algae of the rocks.',
    more: 'At low tide they wedge themselves into cracks and hollows, out of the reach of the waves.',
    icon: 'M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1',
  },
  'bull-kelp': {
    title: 'Bull kelp',
    extract: 'A large brown seaweed with a long, hollow stalk and a float.',
    more: 'The float holds its blades up near the surface, where there is light.',
    icon: 'M8 14.5c0-2.8-2-3.4-2-6s2-3.2 2-7M8 8.2c1.6-.3 3-1.5 3.6-3.2M7.2 11.6c-1.6-.2-3-1.4-3.6-3',
  },
} as const;

export type PageId = keyof typeof PAGES;

export const TITLE = 'Low tide at Bluff Cove';

/** Text, or a link to a page. */
type Part = string | { to: PageId; text: string };

/**
 * The article is set line by line, so that its links are in the same places at every width. None is
 * near either end of a line, where the demo's pointer comes in along the margin.
 */
export const LINES: readonly (readonly Part[])[] = [
  ['Walk the ', { to: 'tide-pools', text: 'tide pools' }, ' at Bluff Cove an hour'],
  ['before the water turns. Each pool holds'],
  ['limpets and a few ', { to: 'sea-urchins', text: 'sea urchins' }, ', wedged into'],
  ['cracks where the waves cannot reach. The'],
  ['outer rocks are draped in ribbons of'],
  ['brown, slippery ', { to: 'bull-kelp', text: 'bull kelp' }, ' at the tideline.'],
];

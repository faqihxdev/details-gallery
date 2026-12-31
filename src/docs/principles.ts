interface Principle {
  slug: string;
  name: string;
  who: string;
  when: string;
  source: { name: string; href: string };
}

const HEURISTICS = {
  who: 'Jakob Nielsen',
  when: '1994, reworded in 2020',
  source: {
    name: '10 Usability Heuristics for User Interface Design',
    href: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
  },
};

/**
 * The design principles the cards are examples of. A card names one or two in its meta.ts and
 * says how it shows them, and its Notes link each to its source.
 */
export const PRINCIPLES = [
  {
    slug: 'feedback',
    name: 'Feedback',
    who: 'Don Norman',
    when: '2013',
    source: {
      name: 'The Design of Everyday Things, revised edition',
      href: 'https://jnd.org/books/the-design-of-everyday-things-revised-and-expanded-edition/',
    },
  },
  {
    slug: 'signifiers',
    name: 'Signifiers',
    who: 'Don Norman',
    when: '2008',
    source: { name: 'Signifiers, not affordances', href: 'https://jnd.org/signifiers-not-affordances/' },
  },
  {
    slug: 'proximity',
    name: 'Proximity',
    who: 'Max Wertheimer',
    when: '1923',
    source: {
      name: 'Laws of Organization in Perceptual Forms',
      href: 'https://psychclassics.yorku.ca/Wertheimer/Forms/forms.htm',
    },
  },
  {
    slug: 'change-blindness',
    name: 'Change blindness',
    who: 'Ronald Rensink, Kevin O’Regan and James Clark',
    when: '1997',
    source: {
      name: 'To See or Not to See: The Need for Attention to Perceive Changes in Scenes',
      href: 'https://www2.psych.ubc.ca/~rensink/publications/download/PsychSci97-RR.pdf',
    },
  },
  {
    slug: 'recognition',
    name: 'Recognition rather than recall',
    ...HEURISTICS,
  },
  {
    slug: 'real-world-match',
    name: 'Match between the system and the real world',
    ...HEURISTICS,
  },
  {
    slug: 'consistency',
    name: 'Consistency and standards',
    ...HEURISTICS,
  },
  {
    slug: 'solve-for-one',
    name: 'Solve for one, extend to many',
    who: 'Microsoft Inclusive Design',
    when: '2016',
    source: { name: 'Inclusive Design Principles', href: 'https://inclusive.microsoft.design/' },
  },
  {
    slug: 'error-prevention',
    name: 'Error prevention',
    ...HEURISTICS,
  },
  {
    slug: 'easy-reversal',
    name: 'Permit easy reversal of actions',
    who: 'Ben Shneiderman',
    when: 'first list 1985, this wording 2016',
    source: {
      name: 'The Eight Golden Rules of Interface Design',
      href: 'https://www.cs.umd.edu/users/ben/goldenrules.html',
    },
  },
  {
    slug: 'error-recovery',
    name: 'Help users recognize, diagnose, and recover from errors',
    ...HEURISTICS,
  },
  {
    slug: 'postels-law',
    name: 'Postel’s law',
    who: 'Jon Postel',
    when: '1980',
    source: { name: 'RFC 761, section 2.10', href: 'https://www.rfc-editor.org/rfc/rfc761' },
  },
  {
    slug: 'restored-state',
    name: 'Restoration of system state',
    who: 'Jef Raskin',
    when: 'after 2000',
    source: {
      name: 'The Humane Environment, specification 84B',
      href: 'https://archive.org/details/Specification84B',
    },
  },
  {
    slug: 'fitts-law',
    name: 'Fitts’s law',
    who: 'Paul Fitts',
    when: '1954',
    source: {
      name: 'The information capacity of the human motor system in controlling the amplitude of movement',
      href: 'https://pubmed.ncbi.nlm.nih.gov/13174710/',
    },
  },
  {
    slug: 'response-time-limits',
    name: 'Response-time limits',
    who: 'Jakob Nielsen',
    when: '1993',
    source: {
      name: 'Response Times: The 3 Important Limits',
      href: 'https://www.nngroup.com/articles/response-times-3-important-limits/',
    },
  },
  {
    slug: 'occupied-time',
    name: 'Occupied time feels shorter than unoccupied time',
    who: 'David Maister',
    when: '1985',
    source: {
      name: 'The Psychology of Waiting Lines',
      href: 'https://davidmaister.com/articles/the-psychology-of-waiting-lines/',
    },
  },
  {
    slug: 'visual-stability',
    name: 'Visual stability',
    who: 'Google',
    when: '2020',
    source: { name: 'Cumulative Layout Shift (CLS)', href: 'https://web.dev/articles/cls' },
  },
  {
    slug: 'object-constancy',
    name: 'Object constancy',
    who: 'Jeffrey Heer and George Robertson',
    when: '2007',
    source: {
      name: 'Animated Transitions in Statistical Data Graphics',
      href: 'https://vis.stanford.edu/files/2007-AnimatedTransitions-InfoVis.pdf',
    },
  },
  {
    slug: 'fluid-interfaces',
    name: 'Fluid interfaces',
    who: 'Apple',
    when: '2018',
    source: {
      name: 'Designing Fluid Interfaces, WWDC 2018',
      href: 'https://developer.apple.com/videos/play/wwdc2018/803/',
    },
  },
] as const satisfies readonly Principle[];

export type PrincipleSlug = (typeof PRINCIPLES)[number]['slug'];

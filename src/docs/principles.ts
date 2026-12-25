interface Principle {
  slug: string;
  name: string;
  who: string;
  when: string;
  /** One to three sentences, for someone who has never heard of it. */
  explanation: string;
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
 * The design principles the cards are examples of, in the order /docs shows them. A card names
 * one or two in its meta.ts. Words in quotation marks are the source's own.
 */
export const PRINCIPLES = [
  {
    slug: 'feedback',
    name: 'Feedback',
    who: 'Don Norman',
    when: '2013',
    explanation:
      'Norman’s word for “communicating the results of an action”. It has to come at once and say something useful. He warns that “poor feedback can be worse than no feedback at all”, because it distracts and tells you nothing.',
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
    explanation:
      'A signifier is a cue that says what can be done here, and where. Something can be possible and still go undone because nothing shows it, so Norman told designers to stop talking about affordances, the actions a thing allows: “what people need, and what design must provide, are signifiers”.',
    source: { name: 'Signifiers, not affordances', href: 'https://jnd.org/signifiers-not-affordances/' },
  },
  {
    slug: 'proximity',
    name: 'Proximity',
    who: 'Max Wertheimer',
    when: '1923',
    explanation:
      'Things that stand close together are seen as one group. Wertheimer, one of the first Gestalt psychologists, showed it with rows of dots: people see groups wherever the gaps are smallest, and find it hard to see them any other way.',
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
    explanation:
      'People miss a change in plain view when something else happens at the same moment, such as a blank, a flicker or a blink. With a blank of 80 ms between a photo and its altered copy, changes took many seconds to find. Without the blank they took about one. The authors concluded that “attention is required to perceive change”.',
    source: {
      name: 'To See or Not to See: The Need for Attention to Perceive Changes in Scenes',
      href: 'https://www2.psych.ubc.ca/~rensink/publications/download/PsychSci97-RR.pdf',
    },
  },
  {
    slug: 'recognition',
    name: 'Recognition rather than recall',
    ...HEURISTICS,
    explanation:
      'It is easier to recognise something in front of you than to recall something that is not, because short-term memory holds little. So keep what people need in view or easy to bring back, and do not make them carry it from one part of the screen to another.',
  },
  {
    slug: 'efficiency-of-use',
    name: 'Flexibility and efficiency of use',
    ...HEURISTICS,
    explanation:
      'Shortcuts “may speed up the interaction for the expert user”, so one design serves the person who comes once and the person who comes every day. The plain way stays for whoever needs it, and the quick way costs a newcomer nothing.',
  },
  {
    slug: 'real-world-match',
    name: 'Match between the system and the real world',
    ...HEURISTICS,
    explanation:
      'A design should follow the conventions people bring with them, “making information appear in a natural and logical order”. When the computer’s own way of storing or ordering things shows through, people have to translate.',
  },
  {
    slug: 'consistency',
    name: 'Consistency and standards',
    ...HEURISTICS,
    explanation:
      'The same action should do the same thing everywhere, other people’s products included. People spend most of their time in those, an observation known as Jakob’s law, so that is where they learned what to expect of yours.',
  },
  {
    slug: 'solve-for-one',
    name: 'Solve for one, extend to many',
    who: 'Microsoft Inclusive Design',
    when: '2016',
    explanation:
      'Design for someone with a permanent disability, and the result helps many more people. A device made for a person with one arm also suits someone with an injured wrist, or a parent holding a baby.',
    source: { name: 'Inclusive Design Principles', href: 'https://inclusive.microsoft.design/' },
  },
  {
    slug: 'error-prevention',
    name: 'Error prevention',
    ...HEURISTICS,
    explanation:
      'Good error messages matter, but the best designs “prevent problems from occurring in the first place”. Many errors are slips: the person meant the right thing, and the hand or the attention missed. The answer is to take away the trap, not to ask people for more care.',
  },
  {
    slug: 'easy-reversal',
    name: 'Permit easy reversal of actions',
    who: 'Ben Shneiderman',
    when: 'first list 1985, this wording 2016',
    explanation:
      'The sixth of Shneiderman’s eight golden rules: “As much as possible, actions should be reversible.” Knowing that a mistake can be undone takes the worry out of acting, and invites people to try what they do not know yet.',
    source: {
      name: 'The Eight Golden Rules of Interface Design',
      href: 'https://www.cs.umd.edu/users/ben/goldenrules.html',
    },
  },
  {
    slug: 'error-recovery',
    name: 'Help users recognize, diagnose, and recover from errors',
    ...HEURISTICS,
    explanation:
      'An error message uses plain words, says exactly what is wrong and suggests a way to fix it. One that says only that something is wrong leaves people to work out the rest.',
  },
  {
    slug: 'postels-law',
    name: 'Postel’s law',
    who: 'Jon Postel',
    when: '1980',
    explanation:
      'Written for computers that send each other data, where it is called the robustness principle: “be conservative in what you do, be liberal in what you accept from others”. Designers borrowed it for forms: take what people enter the way they enter it, and do the tidying yourself. Internet engineers have since warned, in RFC 9413, that accepting faulty input in silence hides problems, so show people what you made of theirs.',
    source: { name: 'RFC 761, section 2.10', href: 'https://www.rfc-editor.org/rfc/rfc761' },
  },
  {
    slug: 'restored-state',
    name: 'Restoration of system state',
    who: 'Jef Raskin',
    when: 'after 2000',
    explanation:
      'Raskin’s rule for a computer that has been switched off and on: “the way it looked and worked when you left is exactly the way it looks and will work when you return”. It holds for anything people leave and come back to, such as a page, a list or a message they have not finished.',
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
    explanation:
      'The further away a target is, and the smaller it is, the longer a hand takes to land on it. Fitts timed people tapping a stylus on two metal plates in turn: each movement took longer as the plates moved apart, and longer again as they got narrower.',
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
    explanation:
      'About 0.1 s feels instant, about 1 s is as long as a train of thought holds, and after about 10 s people turn to something else. Nielsen drew them from research going back to 1968, and each comes with an “about”: they are rules of thumb, not cliffs.',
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
    explanation:
      'A wait with something to do in it feels shorter than the same wait spent watching for its end. Maister wrote this about restaurants, clinics and airports, and offered it as an idea to test, not as a measurement.',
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
    explanation:
      'When things move without warning, people “lose their place while reading” or “click the wrong link or button”. Google scores a page on it as Cumulative Layout Shift, one of the Core Web Vitals. The score leaves out whatever moves within half a second of a press, so a page can pass and still move a button from under a finger.',
    source: { name: 'Cumulative Layout Shift (CLS)', href: 'https://web.dev/articles/cls' },
  },
  {
    slug: 'object-constancy',
    name: 'Object constancy',
    who: 'Jeffrey Heer and George Robertson',
    when: '2007',
    explanation:
      'Something that moves to its new place is seen as the same thing. Something that vanishes and turns up elsewhere has to be found again. Heer and Robertson tested this on charts, where people kept track of items better when a change was animated, and they warn that it misleads when one thing is made to turn into another it has nothing to do with.',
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
    explanation:
      'An interface feels like “an extension of yourself” when it answers at once, can be turned round at any moment, carries a small gesture further, brings things back by the path they left on, and gives softly at its limits. Apple’s designers set this out to explain the gestures of the iPhone X.',
    source: {
      name: 'Designing Fluid Interfaces, WWDC 2018',
      href: 'https://developer.apple.com/videos/play/wwdc2018/803/',
    },
  },
] as const satisfies readonly Principle[];

export type PrincipleSlug = (typeof PRINCIPLES)[number]['slug'];

/** Where a principle's entry is on /docs. */
export const principleId = (slug: PrincipleSlug) => `principle-${slug}`;

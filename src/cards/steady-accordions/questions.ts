interface Question {
  title: string;
  /** Plain paragraphs, or the packing list with its groups. */
  answer: readonly string[] | { intro: string; groups: readonly { name: string; items: readonly string[] }[] };
}

export const PAGE = 'Before you arrive';

export const FACTS = [
  ['Check-in', '2 pm to 8 pm, at the hut'],
  ['Check-out', 'By 11 am'],
  ['Gate', 'Closed from 10 pm to 7 am'],
  ['Shop', '8 am to 6 pm'],
] as const;

/** The first answer is the long one, and it starts open. */
export const QUESTIONS: readonly Question[] = [
  {
    title: 'What should I bring?',
    answer: {
      intro: 'The ground is grass over clay, and nights are cool even in July.',
      groups: [
        { name: 'For sleeping', items: ['Tent, poles and pegs', 'A mallet, as the ground is hard', 'Sleeping bag', 'Mat or airbed', 'Head torch'] },
        { name: 'For cooking', items: ['Stove and gas', 'Lighter or matches', 'One pan with a lid', 'Plates, mugs and cutlery', 'Water carrier'] },
        { name: 'For wet days', items: ['Waterproof coat', 'Boots or wellies', 'Spare socks', 'Playing cards'] },
        { name: 'For the washroom', items: ['Towel', 'Soap and shampoo', 'Flip-flops', '20p coins for the dryer'] },
      ],
    },
  },
  { title: 'Can I bring a dog?', answer: ['Yes, up to two for each pitch. Keep them on a lead, as there are sheep in the next field.'] },
  { title: 'When are quiet hours?', answer: ['From 10 pm to 7 am. Please keep voices low and music off, and leave the car where it is.'] },
  { title: 'Can I light a fire?', answer: ['Yes, in a fire pit that stands off the grass. Pits and dry logs are for hire at the hut.'] },
  { title: 'Where do I park?', answer: ['One car fits beside each pitch. Any others go in the field by the gate, at no cost.'] },
  { title: 'Is there electricity?', answer: ['Pitches 1 to 12 have a hook-up. Bring a lead of 25\u00a0m with a blue plug.'] },
  { title: 'Can I get a signal?', answer: ['It comes and goes. The bench by the hut is the best place, and the hut has Wi-Fi.'] },
  { title: 'Can friends visit?', answer: ['Yes, until 9 pm. Ask them to say hello at the hut first.'] },
  { title: 'Is there a shower?', answer: ['Six, all free, in the block behind the hut. The water is hottest before 8 am.'] },
  { title: 'Can I arrive late?', answer: ['Ring us before 8 pm and we will leave the gate on the latch and a lamp on your pitch.'] },
  { title: 'Can I book a certain pitch?', answer: ['Yes, for £3. Pick it on the map when you book, and it is yours for the whole stay.'] },
  { title: 'Is there a place to swim?', answer: ['The river is a 10 minute walk from the back gate. It has no lifeguard.'] },
  { title: 'Where is the nearest town?', answer: ['3 km down the lane, with two pubs and a chemist. The bus stops at our gate each hour.'] },
  { title: 'Is there a place to wash up?', answer: ['Two sinks with hot water, beside the washrooms.'] },
  { title: 'Where does rubbish go?', answer: ['In the bins by the gate. Glass, tins and food each have their own.'] },
  { title: 'What if I need to cancel?', answer: ['Up to 7 days before, we refund all of it. After that, we move your stay to another date.'] },
];

/** The question the hint and the demo ask for. */
export const ASKED = 2;

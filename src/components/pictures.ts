/** The drawings' own size. The subject stays inside the middle square, which is all a tile shows. */
export const ART = { width: 240, height: 160 };

type Ink = 'far' | 'near' | 'light';

/** A drawing in the card's own colour, at one time of day. */
export interface Drawing {
  tone: 'day' | 'dusk' | 'night';
  /** Flat shapes, back to front. */
  parts: [Ink, string][];
}

interface Picture extends Drawing {
  name: string;
  when: string;
  note: string;
}

/** A circle, as a path. */
export const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const PICTURES: Picture[] = [
  {
    name: 'Harbour',
    when: 'Day 1, morning',
    note: 'The last ferry had gone, so we hired the smallest boat on the quay.',
    tone: 'day',
    parts: [
      ['light', disc(182, 52, 14)],
      ['far', 'M0 114H240V160H0Z'],
      ['near', 'M116 36V102H74ZM64 108H174L160 128H80Z'],
      ['far', 'M124 50V102H158Z'],
    ],
  },
  {
    name: 'Three pines',
    when: 'Day 1, evening',
    note: 'Camp for the first night, out of the wind and just above the path.',
    tone: 'dusk',
    parts: [
      ['light', disc(120, 64, 26)],
      ['far', 'M0 116Q120 88 240 112V160H0Z'],
      ['near', 'M82 50L108 122H56ZM122 38L152 122H92ZM164 58L188 122H140Z'],
    ],
  },
  {
    name: 'Volcano',
    when: 'Day 2, night',
    note: 'It rumbled twice before midnight. Nobody slept, and nobody minded.',
    tone: 'night',
    parts: [
      ['far', `${disc(122, 48, 13)}${disc(140, 36, 10)}`],
      ['near', 'M46 140L102 64H138L194 140Z'],
      ['light', 'M102 64H138L132 84L125 74L118 96L110 76L104 82Z'],
    ],
  },
  {
    name: 'Lighthouse',
    when: 'Day 3, noon',
    note: 'One hundred and twelve steps up, and a keeper who counts them with you.',
    tone: 'day',
    parts: [
      ['light', 'M130 50L240 24V82Z'],
      ['far', 'M0 126H240V160H0Z'],
      ['near', 'M104 128L110 60H130L136 128ZM108 42H132V56H108ZM102 42L120 30L138 42ZM72 134Q120 112 170 134Z'],
      ['light', 'M108 78H132L133.5 94H106.5Z'],
    ],
  },
  {
    name: 'Balloon',
    when: 'Day 4, dawn',
    note: 'Up before the sun, and quiet enough to hear the dogs in the village.',
    tone: 'dusk',
    parts: [
      ['far', 'M0 134Q60 116 120 132T240 126V160H0Z'],
      ['near', 'M120 28C152 28 164 52 157 74C152 88 137 96 133 104H107C103 96 88 88 83 74C76 52 88 28 120 28ZM111 112H129V126H111Z'],
      ['light', 'M120 28C133 44 135 82 126 104H114C105 82 107 44 120 28Z'],
    ],
  },
  {
    name: 'Small island',
    when: 'Day 5, night',
    note: 'One palm, no shop and no signal. We stayed a day longer than planned.',
    tone: 'night',
    parts: [
      ['light', disc(172, 50, 15)],
      ['far', 'M0 126H240V160H0Z'],
      ['near', 'M64 130Q118 100 172 130ZM112 120Q114 90 122 66L130 68Q123 92 124 120Z'],
      ['near', 'M126 70Q104 48 78 66Q104 60 126 74Z'],
      ['near', 'M126 70Q116 40 92 36Q114 50 122 74Z'],
      ['near', 'M126 70Q142 40 168 48Q146 54 128 74Z'],
      ['near', 'M126 70Q152 60 166 86Q146 72 126 76Z'],
    ],
  },
  {
    name: 'Snow peak',
    when: 'Day 6, morning',
    note: 'The map said four hours. It took seven, two of them for lunch.',
    tone: 'day',
    parts: [
      ['far', 'M96 134L166 58L238 134Z'],
      ['near', 'M30 134L108 34L184 134Z'],
      ['light', 'M108 33.4L133 66L120 62L110 76L98 62L83.2 65Z'],
      ['far', 'M0 130H240V160H0Z'],
    ],
  },
  {
    name: 'Cactus',
    when: 'Day 7, evening',
    note: 'Taller than the van. We parked in its shade and it moved without us.',
    tone: 'dusk',
    parts: [
      ['light', disc(120, 76, 42)],
      ['far', 'M0 122Q120 110 240 122V160H0Z'],
      [
        'near',
        'M109 128V48Q109 37 120 37Q131 37 131 48V128ZM131 98H145V74Q145 67 152 67Q159 67 159 74V104Q159 112 151 112H131ZM109 86H95V66Q95 59 88 59Q81 59 81 66V92Q81 100 89 100H109Z',
      ],
    ],
  },
  {
    name: 'Cabin',
    when: 'Day 8, night',
    note: 'The stove was lit when we arrived. We never found out by whom.',
    tone: 'night',
    parts: [
      ['light', `${disc(72, 44, 3)}${disc(172, 38, 3)}${disc(190, 66, 2.5)}${disc(54, 76, 2.5)}`],
      ['far', 'M0 122Q120 110 240 122V160H0Z'],
      ['near', 'M70 84L120 40L170 84ZM82 82H158V128H82Z'],
      ['light', 'M106 92H134V114H106Z'],
    ],
  },
  {
    name: 'Long bridge',
    when: 'Day 9, noon',
    note: 'Forty minutes on foot, with the whole bay below on both sides.',
    tone: 'day',
    parts: [
      ['far', 'M0 120H240V160H0Z'],
      [
        'near',
        'M72 34H84V130H72ZM156 34H168V130H156ZM0 98H240V108H0ZM78 36Q120 124 162 36V44Q120 136 78 44ZM0 94Q58 88 78 36V46Q60 94 0 100ZM240 94Q182 88 162 36V46Q180 94 240 100Z',
      ],
    ],
  },
  {
    name: 'Windmill',
    when: 'Day 10, evening',
    note: 'Still grinding flour on Fridays. It was a Friday, so we have flour.',
    tone: 'dusk',
    parts: [
      ['far', 'M0 124Q120 104 240 124V160H0Z'],
      ['near', 'M102 130L111 66H129L138 130Z'],
      ['light', 'M122 68L152 34L162 43L127 74ZM118 68L88 34L78 43L113 74ZM113 71L78 102L88 111L119 77ZM127 71L162 102L152 111L121 77Z'],
      ['near', disc(120, 72, 6)],
    ],
  },
  {
    name: 'Whale',
    when: 'Day 11, morning',
    note: 'She came up once beside the boat, had a look at us, and left.',
    tone: 'day',
    parts: [
      ['light', disc(64, 100, 18)],
      ['near', 'M108 126C112 98 104 84 82 70C70 63 58 64 50 52C76 44 106 50 120 70C134 50 164 44 190 52C182 64 170 63 158 70C136 84 128 98 132 126Z'],
      ['far', 'M0 112H240V160H0Z'],
    ],
  },
];

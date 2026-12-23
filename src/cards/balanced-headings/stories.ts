/** How strong a shape is drawn, from the palest to the darkest. */
type Tone = 'pale' | 'mid' | 'dark' | 'paper';

interface Story {
  section: string;
  minutes: number;
  heading: string;
  /** The picture, in a box of 320 by 180. Its middle is what a narrow page keeps. */
  shapes: readonly (readonly [Tone, string])[];
}

export const STORIES: readonly Story[] = [
  {
    section: 'Garden',
    minutes: 4,
    heading: 'Keep your basil alive all winter',
    shapes: [
      ['pale', 'M0 146H320V180H0Z'],
      ['mid', 'M157 98C130 100 112 88 106 66C130 62 150 74 157 98ZM163 98C190 100 208 88 214 66C190 62 170 74 163 98Z'],
      ['dark', 'M160 98C140 82 138 52 160 30C182 52 180 82 160 98Z'],
      ['paper', 'M124 96H196L188 146H132Z'],
      ['mid', 'M118 92H202V106H118Z'],
    ],
  },
  {
    section: 'Outdoors',
    minutes: 5,
    heading: 'Six short walks before the snow',
    shapes: [
      ['paper', 'M196 48A17 17 0 1 1 230 48A17 17 0 1 1 196 48Z'],
      ['pale', 'M0 118C50 70 92 74 138 104C190 70 250 60 320 112V180H0Z'],
      ['mid', 'M0 146C70 112 128 118 176 134C226 116 276 122 320 138V180H0Z'],
      ['paper', 'M150 180C146 162 184 156 172 144C166 138 170 135 176 134C182 142 198 146 192 158C188 166 184 172 186 180Z'],
      ['dark', 'M116 78 134 112H124L140 138H92L108 112H98ZM112 138H120V150H112ZM224 92 238 118H230L242 138H206L218 118H210ZM221 138H227V148H221Z'],
    ],
  },
  {
    section: 'Food',
    minutes: 6,
    heading: 'The quiet bakery open all night',
    shapes: [
      ['pale', 'M0 158H320V180H0Z'],
      ['paper', 'M262 18A18 18 0 1 0 280 44A21 21 0 0 1 262 18Z'],
      ['mid', 'M96 56H224V158H96Z'],
      ['paper', 'M110 92H168V134H110ZM180 92H210V158H180Z'],
      ['dark', 'M88 56H232V74A12 12 0 0 1 208 74A12 12 0 0 1 184 74A12 12 0 0 1 160 74A12 12 0 0 1 136 74A12 12 0 0 1 112 74A12 12 0 0 1 88 74ZM118 134C118 118 138 118 138 134ZM142 134C142 122 160 122 160 134Z'],
    ],
  },
];

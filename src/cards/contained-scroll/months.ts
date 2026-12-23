/** The article, one chapter a month, and the list that is open over it. */
export const MONTHS = [
  ['January', 'Order seeds and clean the pots. Prune apple trees on a dry day, while the branches are bare and easy to read.'],
  ['February', 'Start chillies and aubergines indoors. Spread compost over the beds and let the worms dig it in.'],
  ['March', 'Sow peas, broad beans and spinach outside. Cover the first rows on cold nights.'],
  ['April', 'Plant early potatoes in a trench as deep as your hand. Sow carrots thinly, and weed little and often.'],
  ['May', 'Harden off the tomatoes: out by day, in by night, for ten days. Plant them once the frosts have passed.'],
  ['June', 'Tie in the beans as they climb. Water deeply twice a week, and pick strawberries before the birds do.'],
  ['July', 'Pinch out the side shoots on tomatoes. Pick courgettes small, or they turn into marrows overnight.'],
  ['August', 'Lift the onions and dry them in the sun. Sow winter salad where the peas have finished.'],
  ['September', 'Pick apples that come away with a gentle twist. Cut the squashes with a long stalk, so they keep.'],
  ['October', 'Rake the leaves into a wire bin for leaf mould. Plant garlic, one clove at a time, pointed end up.'],
  ['November', 'Plant bare-root trees while the soil is still warm. Clean and oil the tools before you hang them up.'],
  ['December', 'Dig parsnips after the first hard frost, when they are sweetest. Then sit down with the seed list.'],
] as const;

/** Where both articles start: far enough in to have a place to lose, and near enough to the top of the list to see. */
export const START = 3;

/** One notch of a mouse wheel, in most browsers. */
export const NOTCH = 100;

/** What the tray plays: enough to reach the end of the list, a pause, then the same scroll again. */
export const RUN = { notches: 4, more: 4, swipes: 3, moreSwipes: 3, swipe: 130 };

export const PACE = { start: 250, point: 500, notch: 380, swipe: 760, pause: 800, end: 900 };

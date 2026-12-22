export type Mode = 'home' | 'return';

interface Walk {
  slug: string;
  name: string;
  /** Length and time, as the list and the walk's page show them. */
  size: string;
  about: string;
  way: string[];
  /** The route on the map: an SVG path in a 240 by 72 box, and where it starts and ends. */
  route: string;
  from: [number, number];
  to: [number, number];
}

export const WALKS: Walk[] = [
  {
    slug: 'mill-pond',
    name: 'Mill pond',
    size: '2.1 km · 35 min',
    about: 'A flat loop round the pond, with benches all the way.',
    way: ['Start at the mill car park.', 'Keep the water on your left.', 'Cross the sluice back to the mill.'],
    route: 'M60 50C70 22 160 18 176 38S110 64 74 54',
    from: [60, 50],
    to: [74, 54],
  },
  {
    slug: 'long-meadow',
    name: 'Long meadow',
    size: '3.4 km · 50 min',
    about: 'Open grass and big skies. Muddy after rain.',
    way: ['Start at the church gate.', 'Follow the hedge to the stile.', 'Come back along the lane.'],
    route: 'M30 44C70 30 100 52 134 40S190 24 212 34',
    from: [30, 44],
    to: [212, 34],
  },
  {
    slug: 'quarry-steps',
    name: 'Quarry steps',
    size: '4.0 km · 1 h 20 min',
    about: 'Two hundred steps up, and a view for every one.',
    way: ['Start at the quarry gate.', 'Climb the steps to the rim.', 'Take the cart track down.'],
    route: 'M44 58L72 58L72 44L100 44L100 30L128 30L128 18L196 18',
    from: [44, 58],
    to: [196, 18],
  },
  {
    slug: 'heron-bank',
    name: 'Heron bank',
    size: '5.2 km · 1 h 30 min',
    about: 'A riverside path. Go early for the herons.',
    way: ['Start at the footbridge.', 'Follow the bank downstream.', 'Take the bus back from the lock.'],
    route: 'M24 20C60 20 60 52 100 52S140 22 176 22S200 48 218 50',
    from: [24, 20],
    to: [218, 50],
  },
  {
    slug: 'beacon-hill',
    name: 'Beacon hill',
    size: '6.0 km · 2 h',
    about: 'Steep at first, then easy along the top.',
    way: ['Start at the village green.', 'Climb straight to the beacon.', 'Follow the ridge home.'],
    route: 'M40 60C56 50 66 20 96 16S180 22 204 54',
    from: [40, 60],
    to: [204, 54],
  },
  {
    slug: 'old-railway',
    name: 'Old railway',
    size: '7.5 km · 2 h',
    about: 'A level line through two short tunnels.',
    way: ['Start at the old platform.', 'Walk the line through both tunnels.', 'Finish at the station café.'],
    route: 'M20 52L82 40L150 34L220 20',
    from: [20, 52],
    to: [220, 20],
  },
  {
    slug: 'pine-ridge',
    name: 'Pine ridge',
    size: '7.9 km · 2 h 30 min',
    about: 'Forest tracks with one long climb.',
    way: ['Start at the ranger’s hut.', 'Follow the white posts uphill.', 'Turn back at the mast.'],
    route: 'M34 56L64 30L88 46L118 18L148 36L198 16',
    from: [34, 56],
    to: [198, 16],
  },
  {
    slug: 'fern-gorge',
    name: 'Fern gorge',
    size: '8.4 km · 3 h',
    about: 'Down behind the falls, out over the top.',
    way: ['Start at the gorge car park.', 'Take the steps behind the falls.', 'Climb out by the rope bridge.', 'Follow the rim back.'],
    route: 'M42 22C62 24 58 54 92 54S116 28 140 30S158 58 184 50S204 26 198 18',
    from: [42, 22],
    to: [198, 18],
  },
  {
    slug: 'salt-marsh',
    name: 'Salt marsh',
    size: '9.1 km · 2 h 45 min',
    about: 'Boardwalks over the marsh. Check the tide first.',
    way: ['Start at the sea wall.', 'Stay on the boardwalk.', 'Leave the marsh by the hide.'],
    route: 'M26 34L70 34L88 50L140 50L156 28L214 28',
    from: [26, 34],
    to: [214, 28],
  },
  {
    slug: 'three-peaks',
    name: 'Three peaks',
    size: '14.6 km · 5 h',
    about: 'A full day out. Take lunch.',
    way: ['Start at the pass.', 'Climb the peaks from west to east.', 'Come down by the reservoir.'],
    route: 'M22 58L58 20L88 48L120 16L152 46L184 18L218 56',
    from: [22, 58],
    to: [218, 56],
  },
];

/** The walk both cards open on: far enough down the list to need finding again. */
export const START = WALKS.findIndex((walk) => walk.slug === 'fern-gorge');

export const HOST = 'hike.example';
export const VISITOR = 'Mia';

export const presses = (n: number): string => (n === 1 ? '1 press' : `${n} presses`);

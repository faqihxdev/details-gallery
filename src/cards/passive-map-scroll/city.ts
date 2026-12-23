/** The drawn city, in its own units: one unit is 1 px at zoom 16, the zoom the page opens at. */
export const CITY = { width: 5000, height: 1600 };

/** The café's pin, and what the map is centred on to begin with. */
export const CAFE = { x: 2500, y: 792 };
export const HOME = { x: 2500, y: 800, zoom: 16 };

/** Three notches of the wheel out from the café is the whole city. */
export const ZOOM = { min: 13, max: 17 };

export const scaleOf = (zoom: number): number => 2 ** (zoom - HOME.zoom);

export const showZoom = (zoom: number): string => String(Math.round(zoom * 10) / 10);

const EAST = [150, 170, 130, 160, 120, 180, 140];
const WEST = [140, 160, 120, 180, 150, 130, 170];

/** Side streets run out from the café both ways, leaning a little more the further they are from it. */
function sideStreets(): string {
  const at: number[] = [];
  for (let x = 2560, i = 0; x < CITY.width + 200; x += EAST[i++ % EAST.length]) at.push(x);
  for (let x = 2400, i = 0; x > -200; x -= WEST[i++ % WEST.length]) at.push(x);
  const down = at.map((x) => {
    const lean = Math.round((x - CAFE.x) * 0.07);
    return `M${x - lean} -20Q${x} 700 ${x + lean} 1620`;
  });
  const across = [70, 180, 300, 400, 520, 620, 730, 930, 1050, 1160].map(
    (y, i) => `M-20 ${y + 90}Q${CAFE.x} ${y - 90 + (i % 2) * 4} ${CITY.width + 20} ${y + 90}`,
  );
  return [...down, ...across].join('');
}

export const STREETS = sideStreets();

export const MAIN_ROADS =
  'M-20 1010C900 960 1500 820 2100 820H2900C3500 820 4200 1000 5020 960' +
  'M1500 -20C1900 260 2500 420 2960 820' +
  'M2090 820C2040 500 2200 200 2600 -20' +
  'M3710 -20C3650 400 3760 700 3720 900' +
  'M-20 330C500 260 900 520 1330 905';

export const SEA =
  'M-20 1330C500 1240 1000 1290 1450 1180C1750 1110 1950 1040 2060 930L2100 852H2378V990H2402V852H2618' +
  'L2650 930C2900 980 3200 1120 3600 1160C4100 1200 4500 1130 5020 1190V1620H-20Z';

export const RIVER = 'M3250 -20C3150 250 3350 450 3240 700C3200 850 3230 1000 3300 1160';

export const PARKS =
  'M2572 744H2706V803H2572Z' +
  'M2640 210Q2900 160 3060 230Q3110 400 3030 540Q2900 610 2790 520Q2650 400 2640 210Z' +
  'M900 420Q1130 330 1350 440Q1440 610 1290 720Q1080 770 940 660Q850 540 900 420Z' +
  'M4080 330Q4330 270 4480 400Q4520 590 4350 680Q4150 690 4060 560Z' +
  'M1650 930Q1800 880 1880 960Q1840 1060 1700 1090Q1610 1020 1650 930Z';

/** Houses on the blocks around the café: they show at street zoom and blur into the block further out. */
export const HOUSES =
  'M2416 746h34v24h-34ZM2456 746h28v20h-28ZM2512 746h34v26h-34ZM2416 776h26v26h-26ZM2520 780h26v22h-26Z' +
  'M2414 684h40v26h-40ZM2462 690h30v20h-30ZM2500 682h44v28h-44ZM2580 684h50v26h-50ZM2638 690h36v20h-36Z' +
  'M2316 746h30v26h-30ZM2352 746h32v24h-32ZM2316 780h40v22h-40ZM2362 778h22v24h-22Z' +
  'M2634 846h40v30h-40ZM2682 846h34v26h-34Z';

interface Label {
  text: string;
  x: number;
  y: number;
  kind: 'street' | 'district' | 'water';
}

export const LABELS: readonly Label[] = [
  { text: 'Mill Lane', x: 2478, y: 730, kind: 'street' },
  { text: 'Quay Street', x: 2606, y: 820, kind: 'street' },
  { text: 'Harbour', x: 2500, y: 864, kind: 'water' },
  { text: 'Northgate', x: 2340, y: 330, kind: 'district' },
  { text: 'Westfield', x: 1660, y: 640, kind: 'district' },
  { text: 'Eastby', x: 3520, y: 1000, kind: 'district' },
];

/** Street names show close up, and the city's districts from further out. */
export const labelShows = (label: Label, zoom: number): boolean =>
  label.kind === 'district' ? zoom < 14.5 : zoom >= 15.5;

/** How much wheel makes one zoom level. A mouse sends about 100 px for each notch. */
export const NOTCH = 100;

/** What the tray plays with the pointer over the map: three notches down, or two swipes up on a touch screen. */
export const RUN = { notches: 3, swipes: 2, swipe: 90 };

/** Pauses before each step of the tray's run, slow enough to watch both windows. */
export const PACE = { start: 500, point: 700, notch: 750, swipe: 1100, end: 900 };

export const HOURS = [
  ['Monday to Friday', '7:00 to 18:00'],
  ['Saturday', '8:00 to 18:00'],
  ['Sunday', '9:00 to 16:00'],
] as const;

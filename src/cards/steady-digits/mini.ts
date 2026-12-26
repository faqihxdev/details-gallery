type Digits = Record<string, [width: number, shape: string]>;

/** Instrument Sans Bold: how wide a digit is, and its shape. */
const OWN: Digits = {
  '0': [68.2, 'M34 1Q25 1 18-4Q11-8 7-17Q3-25 3-36Q3-47 7-55Q11-64 18-68Q25-73 34-73Q43-73 50-68Q57-64 61-55Q65-47 65-36Q65-25 61-17Q57-8 50-4Q43 1 34 1ZM34-12Q39-12 42-15Q46-19 47-24Q49-30 49-36Q49-43 47-48Q46-54 42-57Q39-60 34-60Q29-60 26-57Q22-54 21-48Q19-43 19-36Q19-30 21-24Q22-18 26-15Q29-12 34-12Z'],
  '1': [38.5, 'M18 0V-59L20-57Q19-54 16-52Q13-49 9-47Q6-45 1-44V-59Q5-60 9-62Q13-64 16-66Q19-69 21-72H34V0Z'],
  '2': [56.3, 'M2 0V-12Q12-20 19-26Q26-32 30-36Q34-41 35-44Q37-48 37-52Q37-56 35-59Q32-61 28-61Q24-61 21-58Q18-56 17-51H2Q3-61 10-67Q17-73 29-73Q40-73 47-67Q53-61 53-50Q53-46 52-41Q50-36 46-31Q42-26 36-21Q29-15 20-7L16-12H55V0Z'],
  '9': [62.4, 'M29 1Q21 1 16-2Q10-5 7-10Q4-15 4-21H19Q19-16 22-13Q25-11 30-11Q33-11 36-12Q38-14 40-17Q41-20 42-25Q42-30 42-37Q40-31 36-29Q31-27 26-27Q19-27 14-30Q8-33 5-38Q2-43 2-50Q2-57 6-62Q9-67 15-70Q21-73 30-73Q44-73 52-64Q59-54 59-37Q59-25 56-17Q52-8 46-4Q39 1 29 1ZM31-39Q36-39 39-42Q42-45 42-50Q42-53 41-55Q40-58 37-60Q35-61 31-61Q25-61 22-58Q19-55 19-50Q19-45 22-42Q25-39 31-39Z'],
};

/** The same digits with tabular-nums. The 1 gets a foot to fill its width; the 2 and the 9 hardly change. */
const ONE_WIDTH: Digits = {
  '0': [60, 'M30 1Q22 1 15-4Q9-9 5-17Q1-25 1-36Q1-47 5-55Q9-64 15-68Q22-73 30-73Q38-73 45-68Q51-64 55-55Q59-47 59-36Q59-25 55-17Q51-8 45-4Q38 1 30 1ZM30-12Q34-12 37-15Q40-19 41-24Q42-30 42-36Q42-43 41-48Q40-54 37-57Q34-60 30-60Q26-60 23-57Q20-54 19-48Q18-43 18-36Q18-30 19-24Q20-18 23-15Q26-12 30-12Z'],
  '1': [60, 'M27-4V-59L29-57Q27-54 25-51Q22-49 19-47Q16-45 12-44V-59Q15-60 19-62Q22-64 25-66Q28-69 29-72H43V-12H56V0H12V-12H27Z'],
  '2': [60, OWN['2'][1]],
  '9': [60, OWN['9'][1]],
};

const COLON = 28.5;
/** The seconds the loop counts through, one for each quarter of it. */
const SECONDS = ['09', '10', '11', '12'];
/** As mini.css draws them, in em: one unit of a shape, where the button is after a time of no width, and a step of the line. */
const UNIT = 2.4 / 72;
const BESIDE = 1.8;
const STEP = 0.8;

function timer(cls: string, digits: Digits): string {
  const wide = (digit: string) => digits[digit][0];
  const glyph = (digit: string, x: number, y = 0, name = '') =>
    `<path${name && ` class="${name}"`} transform="translate(${x} ${y})" d="${digits[digit][1]}"/>`;
  const colon = wide('0') + 6;
  const tens = wide('0') + COLON;
  const units = SECONDS.map((pair, i) => glyph(pair[1], tens + wide('0'), i * 100)).join('');
  const fixed =
    glyph('0', 0) +
    `<path d="M${colon} 0v-16h16v16ZM${colon}-32v-17h16v17Z"/>` +
    glyph('0', tens, 0, 't0') +
    glyph('1', tens, 0, 't1');

  const edges = SECONDS.map((pair) => BESIDE + (tens + wide(pair[0]) + wide(pair[1])) * UNIT).reverse();
  const line = [...edges, ...edges].map((edge) => `H${edge.toFixed(2)}v${STEP}`).join('');

  return `<div class="sur ${cls}"><i class="tm"><svg viewBox="0 -74 230 76">${fixed}</svg><i class="at"><i class="u"><svg viewBox="0 -74 230 400">${units}</svg></i></i></i><b class="go"></b><i class="tr"><i class="ln"><svg viewBox="0 -0.2 14.6 6.8"><path d="M${edges[0].toFixed(2)} 0${line}"/></svg></i></i></div>`;
}

export const mini = timer('own', OWN) + timer('one', ONE_WIDTH);

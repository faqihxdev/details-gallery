export interface Sheet {
  title: string;
  lines: readonly string[];
}

export interface PotteryClass extends Sheet {
  meta: string;
}

export const STUDIO = 'Clay Lane Studio';

export const VISIT: Sheet = {
  title: 'Find us',
  lines: ['12 Clay Lane, by the bakery.', 'Ring the green bell.'],
};

export const CLASSES: readonly PotteryClass[] = [
  { title: 'First bowls', meta: 'Beginners, 2 hours', lines: ['Saturdays at 10:00.', 'Starts on 9 January.'] },
  { title: 'Wheel throwing', meta: 'Six weeks', lines: ['Tuesdays at 18:30.', 'Starts on 12 January.'] },
  { title: 'Glazing', meta: 'One evening', lines: ['Thursday 14 January at 19:00.', 'Bring a pot fired once.'] },
  { title: 'Hand building', meta: 'Four weeks', lines: ['Mondays at 18:30.', 'Starts on 18 January.'] },
  { title: 'Family clay', meta: 'Ages 5 and up', lines: ['Sundays at 11:00.', 'Starts on 10 January.'] },
  { title: 'Open studio', meta: 'For past students', lines: ['Fridays, 14:00 to 20:00.', 'Come and go as you like.'] },
];

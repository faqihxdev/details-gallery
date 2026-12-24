export type Tool = 'archive' | 'snooze' | 'delete';

export const TOOLS: Record<Tool, { label: string; path: string }> = {
  archive: {
    label: 'Archive',
    path: 'M3.5 4.5h13v3.5h-13zM4.75 8v7.5h10.5V8M8.25 11h3.5',
  },
  snooze: {
    label: 'Snooze',
    path: 'M10 4.75a5.75 5.75 0 1 1 0 11.5a5.75 5.75 0 0 1 0-11.5M10 7.5v3.25l2 1.25M2.9 5.6l2.3-2.1M17.1 5.6l-2.3-2.1',
  },
  delete: {
    label: 'Delete',
    path: 'M4 5.75h12M8 5.75V4h4v1.75M5.75 5.75l.7 10.5h7.1l.7-10.5M8.6 8.75v4.5M11.4 8.75v4.5',
  },
};

interface Message {
  from: string;
  initials: string;
  time: string;
  subject: string;
  body: string;
}

export const MESSAGES: readonly Message[] = [
  {
    from: 'Maya Chen',
    initials: 'MC',
    time: '9:41',
    subject: 'Lunch on Thursday',
    body: 'The noodle place has a table for four at half past twelve. Shall I take it?',
  },
  {
    from: 'Harbour Lettings',
    initials: 'HL',
    time: '9:12',
    subject: 'Lease to sign',
    body: 'Both of you need to sign page four. Please send it back by Friday.',
  },
  {
    from: 'Sam Ortiz',
    initials: 'SO',
    time: '8:56',
    subject: 'Photos from Saturday',
    body: 'All forty are in the folder now. The one by the lake came out best.',
  },
  {
    from: 'City Rail',
    initials: 'CR',
    time: '8:30',
    subject: 'Your refund code',
    body: 'Your 7:15 train did not run. Use the code by the end of the month.',
  },
  {
    from: 'Priya Nair',
    initials: 'PN',
    time: '8:04',
    subject: 'Notes for Monday',
    body: 'I have added the two slides you asked for. Have a look before the call.',
  },
  {
    from: 'Elm Street Clinic',
    initials: 'EC',
    time: '7:45',
    subject: 'Appointment moved',
    body: 'Dr Weber will see you at ten on the 14th. Bring the letter with you.',
  },
];

/** The furthest a hurried press lands from where it was aimed: enough to reach the next button from the middle of one. */
export const REACH = 44;

/**
 * Hurried aim: how far each press lands from where it was aimed, in pixels. The order is fixed, and
 * both cards go through the same one, so only the layout decides what a press costs.
 */
export const DRIFT: readonly (readonly [x: number, y: number])[] = [
  [8, 4],
  [REACH, -5],
  [-12, 5],
  [-REACH, -4],
];

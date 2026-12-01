export interface Note {
  id: string;
  title: string;
  meta: string;
}

export const NOTES: readonly Note[] = [
  { id: 'packing', title: 'Trip packing list', meta: 'Edited 2 h ago' },
  { id: 'sourdough', title: 'Sourdough timings', meta: 'Edited yesterday' },
  { id: 'gifts', title: 'Gift ideas for Dad', meta: 'Edited 3 days ago' },
  { id: 'standup', title: 'Standup notes', meta: 'Edited last week' },
  { id: 'books', title: 'Books to borrow', meta: 'Edited 12 Nov' },
];

export const UNDO_MS = 5000;

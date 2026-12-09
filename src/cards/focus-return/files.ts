export interface FileItem {
  id: number;
  name: string;
  meta: string;
}

export const FILES: FileItem[] = [
  { id: 1, name: 'Budget.xlsx', meta: '48 KB · Edited today' },
  { id: 2, name: 'Brief.docx', meta: '112 KB · Edited Monday' },
  { id: 3, name: 'Logo.svg', meta: '6 KB · Edited 2 Dec' },
  { id: 4, name: 'Minutes.pdf', meta: '230 KB · Edited 28 Nov' },
];

/** The part of a name before its extension, which the name field selects on open. */
export const stemLength = (name: string): number => {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? dot : name.length;
};

export const quoted = (name: string): string => `‘${name}’`;

export const presses = (n: number): string => (n === 1 ? '1 Tab' : `${n} Tabs`);

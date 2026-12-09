export interface MenuSpec {
  id: string;
  label: string;
  /** Path data for a 16 px icon drawn before the label. */
  icon?: string;
  /** An icon-only trigger keeps its label for assistive technology. */
  iconOnly?: boolean;
  side: 'below' | 'above';
  align: 'start' | 'end';
  items: string[];
}

export const MENUS: MenuSpec[] = [
  { id: 'file', label: 'File', side: 'below', align: 'start', items: ['New', 'Duplicate', 'Rename'] },
  {
    id: 'more',
    label: 'More',
    icon: 'M3.5 8h.01M8 8h.01M12.5 8h.01',
    iconOnly: true,
    side: 'below',
    align: 'end',
    items: ['Pin', 'Archive', 'Print'],
  },
  {
    id: 'add',
    label: 'Add',
    icon: 'M8 3.5v9M3.5 8h9',
    side: 'above',
    align: 'start',
    items: ['Text', 'Image', 'Table'],
  },
  { id: 'share', label: 'Share', side: 'above', align: 'end', items: ['Copy link', 'Email', 'Export'] },
];

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Origin {
  /** Measured from the menu's own top left corner, in px. */
  x: number;
  y: number;
  label: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The point of the menu nearest the centre of its trigger. Both boxes share one coordinate space. */
export function originToward(menu: Box, trigger: Box): Origin {
  const x = clamp(trigger.left + trigger.width / 2 - menu.left, 0, menu.width);
  const y = clamp(trigger.top + trigger.height / 2 - menu.top, 0, menu.height);
  const row = y <= 0 ? 'top' : y >= menu.height ? 'bottom' : 'centre';
  const column = x < menu.width / 3 ? 'left' : x > (menu.width * 2) / 3 ? 'right' : 'centre';
  return { x, y, label: row === column ? 'centre' : `${row} ${column}` };
}

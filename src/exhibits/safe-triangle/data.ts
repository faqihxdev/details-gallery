export interface Point {
  x: number;
  y: number;
}

export interface Triangle {
  apex: Point;
  top: Point;
  bottom: Point;
}

export interface GroceryGroup {
  name: string;
  items: string[];
}

export const GROCERIES: GroceryGroup[] = [
  { name: 'Fruit', items: ['Apples', 'Bananas', 'Mangoes', 'Lychees', 'Dragon fruit', 'Passionfruit'] },
  { name: 'Vegetables', items: ['Kai lan', 'Bok choy', 'Carrots', 'Long beans', 'Okra', 'Sweet potato'] },
  { name: 'Bakery', items: ['Sourdough', 'Kaya buns', 'Croissants', 'Bagels', 'Pandan chiffon', 'Focaccia'] },
  { name: 'Dairy', items: ['Milk', 'Yoghurt', 'Butter', 'Cheddar', 'Feta', 'Cream'] },
  { name: 'Pantry', items: ['Jasmine rice', 'Soy sauce', 'Sambal', 'Oats', 'Lentils', 'Olive oil'] },
  { name: 'Frozen', items: ['Dumplings', 'Peas', 'Ice cream', 'Edamame', 'Prawns', 'Berries'] },
];

export const TARGET = 'Passionfruit';

// Pausing this long inside the triangle reads as "I meant the item I'm on".
export const REST_MS = 350;

function sign(p: Point, a: Point, b: Point): number {
  return (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
}

export function inTriangle(p: Point, t: Triangle): boolean {
  const d1 = sign(p, t.apex, t.top);
  const d2 = sign(p, t.top, t.bottom);
  const d3 = sign(p, t.bottom, t.apex);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

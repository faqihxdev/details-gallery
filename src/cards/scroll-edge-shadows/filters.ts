export interface Filter {
  id: string;
  name: string;
  count: number;
  items: readonly string[];
}

/** Sale sits last, past the edge in either window, as the filter people come looking for. */
export const FILTERS: readonly Filter[] = [
  { id: 'all', name: 'All', count: 248, items: ['Waxed field jacket', 'Linen camp shirt', 'Straight jeans', 'Canvas tote'] },
  { id: 'new', name: 'New in', count: 36, items: ['Waxed field jacket', 'Ribbed beanie', 'Quilted liner', 'Cotton cap'] },
  { id: 'jackets', name: 'Jackets', count: 24, items: ['Waxed field jacket', 'Quilted liner', 'Chore coat', 'Rain shell'] },
  { id: 'shirts', name: 'Shirts', count: 41, items: ['Linen camp shirt', 'Oxford shirt', 'Flannel overshirt', 'Denim shirt'] },
  { id: 'jeans', name: 'Jeans', count: 19, items: ['Straight jeans', 'Selvedge jeans', 'Wide-leg jeans', 'Black slim jeans'] },
  { id: 'shoes', name: 'Shoes', count: 31, items: ['Suede desert boot', 'Canvas trainer', 'Leather loafer', 'Trail runner'] },
  { id: 'bags', name: 'Bags', count: 14, items: ['Canvas tote', 'Roll-top backpack', 'Leather card holder', 'Sling bag'] },
  { id: 'hats', name: 'Hats', count: 12, items: ['Ribbed beanie', 'Cotton cap', 'Bucket hat', 'Wool flat cap'] },
  { id: 'sale', name: 'Sale', count: 57, items: ['Oxford shirt, 40% off', 'Merino crew, 30% off', 'Rain shell, 25% off', 'Sling bag, 50% off'] },
];

export const quoted = (name: string): string => `‘${name}’`;

export const filters = (n: number): string => `${n} ${n === 1 ? 'filter' : 'filters'}`;

type Status = 'Paid' | 'Packed' | 'Sent';

export interface Order {
  id: number;
  name: string;
  items: string;
  note: string;
  status: Status;
}

export const LOAD_TIME = { min: 400, max: 3000, step: 100, initial: 1200 };

/** How long the tray leaves an order open before it presses Back. */
export const READ_MS = 900;

const START: readonly Order[] = [
  { id: 1048, name: 'Mei Tan', items: 'Two enamel mugs, blue', note: 'Leave with reception on the ground floor.', status: 'Paid' },
  { id: 1047, name: 'Omar Reyes', items: 'Oak serving board', note: 'It is a present. No receipt in the box, please.', status: 'Paid' },
  { id: 1046, name: 'Ines Duarte', items: 'Linen apron and two tea towels', note: 'The side gate is open until six.', status: 'Packed' },
  { id: 1045, name: 'Jonas Berg', items: 'Stoneware bowl, large', note: 'Ring the top bell. The other one is broken.', status: 'Packed' },
];

const NEW_ORDER: Order = {
  id: 1049,
  name: 'Lena Fischer',
  items: 'Cast iron trivet',
  note: 'Please call before you deliver.',
  status: 'Paid',
};

/** What happens at the shop, one step each time an order is opened. */
const EVENTS: readonly ((orders: Order[]) => Order[])[] = [
  move(1045, 'Sent'),
  (orders) => [NEW_ORDER, ...orders],
  move(1048, 'Packed'),
  move(1047, 'Packed'),
  (orders) => orders,
  move(1046, 'Sent'),
  move(1049, 'Packed'),
];

function move(id: number, status: Status) {
  return (orders: Order[]) => orders.map((order) => (order.id === id ? { ...order, status } : order));
}

/** The server's orders after this many steps, newest first. */
function ordersAt(step: number): Order[] {
  return EVENTS.slice(0, step).reduce((orders, event) => event(orders), [...START]);
}

/** The drawn network: the answer, or a failure, after the delay. */
export function fetchOrders(step: number, delay: number, fails: boolean, signal: AbortSignal): Promise<Order[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => (fails ? reject(new Error('No answer')) : resolve(ordersAt(step))), delay);
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  });
}

/** 14 ms, 1.2 s. */
export const span = (ms: number): string => (ms < 950 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`);

/** What a refresh changed, in words. */
export function news(before: readonly Order[], after: readonly Order[]): string {
  const old = new Map(before.map((order) => [order.id, order.status]));
  const moved = after.filter((order) => old.has(order.id) && old.get(order.id) !== order.status);
  const added = after.filter((order) => !old.has(order.id)).length;
  const parts: string[] = [];
  if (moved.length === 1) parts.push(`Order ${moved[0].id} is now ${moved[0].status}.`);
  else if (moved.length > 1) parts.push(`${moved.length} orders changed.`);
  if (added > 0) parts.push(added === 1 ? '1 new order waits at the top.' : `${added} new orders wait at the top.`);
  return parts.join(' ');
}

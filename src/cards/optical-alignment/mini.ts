import { icon } from '../mini-parts';

const TRIANGLE = 'M7 5.5 18 12 7 18.5Z';
const BOOKMARK = 'M7 4h10v16l-5-4-5 4Z';

export const mini = `<u class="play"><u class="ink">${icon(TRIANGLE)}</u><i class="axis"></i></u><u class="save">${icon(BOOKMARK, 'mark')}<i class="word"></i><i class="axis"></i></u>`;

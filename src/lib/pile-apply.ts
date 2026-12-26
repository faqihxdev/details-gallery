interface PileItem {
  slug: string;
  title: string;
  warm?: string;
}

export interface DeckPile {
  name: string;
  items: PileItem[];
}

/**
 * Rewrites the back chip, turn links, and Notes counter to match the visitor's active pile.
 * Kept self-contained (no imports, no outer names) so CardPage and PageBar can inline its source
 * for reloads while pile.ts calls it directly on incoming Astro swap documents.
 */
export function applyPile(doc: Document, steps?: number, overridePile?: DeckPile | null): void {
  try {
    let n = steps;
    if (typeof n !== 'number') {
      const st = window.history.state;
      const d = st && typeof st === 'object' ? (st as { deckSteps?: unknown }).deckSteps : 0;
      n = typeof d === 'number' && Number.isInteger(d) && d > 0 ? d : 0;
    }
    const fromDeck = n > 0;
    const back = doc.querySelector<HTMLAnchorElement>('[data-back-to-deck][data-back-direct]');
    if (back) {
      const text = fromDeck ? 'Back to deck' : 'details.gallery';
      back.title = text;
      const label = back.lastElementChild;
      if (label) label.textContent = text;
    }

    const mid = doc.querySelector<HTMLElement>('[data-pm-card-slug]');
    if (!mid || !fromDeck) return;
    const slug = mid.getAttribute('data-pm-card-slug');
    if (!slug) return;

    let pile: unknown = null;
    if (overridePile !== undefined) {
      pile = overridePile;
    } else {
      try {
        const raw = window.sessionStorage.getItem('dg-pile');
        pile = raw ? JSON.parse(raw) : null;
      } catch {
        pile = null;
      }
    }
    if (!pile || typeof pile !== 'object') return;
    const name = (pile as { name?: unknown }).name;
    const rawItems = (pile as { items?: unknown }).items;
    if (typeof name !== 'string' || !name || !Array.isArray(rawItems) || rawItems.length === 0) return;

    const items: PileItem[] = [];
    for (let k = 0; k < rawItems.length; k++) {
      const entry = rawItems[k];
      if (!entry || typeof entry !== 'object') return;
      const s = (entry as { slug?: unknown }).slug;
      const t = (entry as { title?: unknown }).title;
      const w = (entry as { warm?: unknown }).warm;
      if (typeof s !== 'string' || !/^[a-z0-9-]+$/.test(s) || typeof t !== 'string' || !t) return;
      let warm = '';
      if (typeof w === 'string' && w.length > 0) {
        const parts = w.split(' ');
        let ok = true;
        for (let j = 0; j < parts.length; j++) {
          if (!parts[j].startsWith('/_astro/')) {
            ok = false;
            break;
          }
        }
        if (ok) warm = w;
      }
      items.push(warm ? { slug: s, title: t, warm } : { slug: s, title: t });
    }

    let index = -1;
    for (let k = 0; k < items.length; k++) {
      if (items[k].slug === slug) {
        index = k;
        break;
      }
    }
    if (index < 0) return;

    for (let side = 0; side < 2; side++) {
      const isPrev = side === 0;
      const existing = isPrev ? mid.firstElementChild : mid.lastElementChild;
      if (!existing) continue;
      const item = isPrev
        ? index > 0
          ? items[index - 1]
          : null
        : index < items.length - 1
          ? items[index + 1]
          : null;
      if (!item) {
        const none = doc.createElement('span');
        none.className = 'pm-turn-none';
        none.setAttribute('aria-hidden', 'true');
        existing.replaceWith(none);
        continue;
      }
      const kind = isPrev ? 'Previous card: ' : 'Next card: ';
      const href = '/details/' + item.slug;
      const link = doc.createElement('a');
      link.className = isPrev ? 'pm-chip pm-turn' : 'pm-chip pm-turn pm-turn-next';
      link.setAttribute('href', href);
      link.setAttribute('rel', isPrev ? 'prev' : 'next');
      link.title = kind + item.title;
      const warm = item.warm || (existing.getAttribute('href') === href ? existing.getAttribute('data-warm') : '');
      if (warm) link.setAttribute('data-warm', warm);

      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('aria-hidden', 'true');
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', isPrev ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5');
      svg.append(path);

      const label = doc.createElement('span');
      label.className = 'pm-turn-label';
      const prefix = doc.createElement('span');
      prefix.className = 'pm-turn-kind';
      prefix.textContent = kind;
      label.append(prefix, item.title);

      if (isPrev) link.append(svg, label);
      else link.append(label, svg);
      existing.replaceWith(link);
    }

    const pos = doc.querySelector<HTMLElement>('[data-pm-pile-pos]');
    if (pos) {
      const shown = doc.createElement('span');
      shown.setAttribute('aria-hidden', 'true');
      shown.textContent = index + 1 + ' / ' + items.length;
      const sr = doc.createElement('span');
      sr.className = 'vh';
      sr.textContent = 'Card ' + (index + 1) + ' of ' + items.length + ' in ' + name;
      pos.replaceChildren(shown, sr);
    }
  } catch {
    // Storage or DOM errors fall back to the static whole-deck links.
  }
}

import type { APIRoute, GetStaticPaths } from 'astro';
import { DECK, getCard } from '@/cards/deck';
import { getCardTheme } from '@/cards/card-theme';
import { renderCardOg, renderPageOg, type CardOptions } from '@/lib/og';

export const prerender = true;

/** The pages beside the deck share this route: each card's slug, plus one name per page. */
const PAGES = ['about', 'docs', 'skill', 'design-language'] as const;

export const getStaticPaths: GetStaticPaths = () => [
  ...DECK.map((card) => ({ params: { slug: card.slug } })),
  ...PAGES.map((slug) => ({ params: { slug } })),
];

const coloursOf = (slug: string) => getCardTheme(getCard(slug)!);

function pageImage(slug: (typeof PAGES)[number]): Promise<Uint8Array> {
  if (slug === 'design-language') return renderPageOg('The design language', 'rules');
  if (slug === 'skill') {
    const layout = coloursOf('thumb-reach');
    const input = coloursOf('actions-without-hover');
    const cards: CardOptions[] = [
      { kind: 'with', colours: input, label: 'Input', width: 250, left: 600, top: 160, rotate: -10 },
      { kind: 'with', colours: layout, label: 'Layout', width: 282, left: 848, top: 112, rotate: 6 },
    ];
    return renderPageOg('A skill for coding agents', cards, layout);
  }
  if (slug === 'docs') {
    const intent = coloursOf('safe-triangle');
    const feedback = coloursOf('delayed-spinners');
    const cards: CardOptions[] = [
      { kind: 'with', colours: feedback, label: 'Feedback', width: 250, left: 600, top: 160, rotate: -10 },
      { kind: 'with', colours: intent, label: 'Intent', width: 282, left: 848, top: 112, rotate: 6 },
    ];
    return renderPageOg('How details are chosen', cards, intent);
  }
  const fan = ['undo-over-confirm', 'interruptible-motion', 'safe-triangle'];
  const cards: CardOptions[] = fan.map((slug, i) => ({
    kind: 'with',
    colours: coloursOf(slug),
    // Only the front card's name is in full view; the others would show as cut-off words.
    label: i === fan.length - 1 ? getCard(slug)!.title : '',
    width: 236,
    left: 640 + i * 130,
    top: 150 - (i === 2 ? 34 : i * 10),
    rotate: -12 + i * 10,
  }));
  return renderPageOg('About details.gallery', cards, coloursOf('safe-triangle'));
}

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug!;
  const card = getCard(slug);
  const png = card
    ? await renderCardOg(card.title, getCardTheme(card))
    : await pageImage(slug as (typeof PAGES)[number]);
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' },
  });
};

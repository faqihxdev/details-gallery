import type { APIRoute, GetStaticPaths } from 'astro';
import { DECK } from '@/cards/deck';
import { getCardTheme } from '@/cards/card-theme';
import type { CardMeta } from '@/cards/types';
import { renderOgPng } from '@/lib/og';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  DECK.map((card) => ({
    params: { slug: card.slug },
    props: { card },
  }));

export const GET: APIRoute = async ({ props }) => {
  const { card } = props as { card: CardMeta };

  const theme = getCardTheme(card);
  const png = await renderOgPng({
    title: card.title,
    subtitle: card.medium,
    description: card.cardSummary,
    badge: card.category,
    accent: theme.c,
    accentHi: theme.hi,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};

import type { APIRoute } from 'astro';
import { DECK } from '@/cards/deck';
import { renderOgPng } from '@/lib/og';

export const prerender = true;

export const GET: APIRoute = async () => {
  const png = await renderOgPng({
    title: 'Small interface details, felt side by side.',
    description:
      'Small UI decisions nobody notices until one is missing, each shown without and with.',
    badge: `${DECK.length} cards`,
    isHome: true,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};

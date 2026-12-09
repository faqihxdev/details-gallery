import type { APIRoute } from 'astro';
import { DECK } from '@/cards/deck';
import { getCardTheme } from '@/cards/card-theme';
import { renderHomeOg } from '@/lib/og';

export const prerender = true;

export const GET: APIRoute = async () => {
  const png = await renderHomeOg(DECK.map((card) => ({ title: card.title, colours: getCardTheme(card) })));
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' },
  });
};

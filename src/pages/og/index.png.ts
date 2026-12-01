import type { APIRoute } from 'astro';
import { EXHIBITS } from '@/exhibits/registry';
import { renderOgPng } from '@/lib/og';

export const prerender = true;

export const GET: APIRoute = async () => {
  const png = await renderOgPng({
    title: 'Small interface details, felt side by side.',
    description:
      'Interactive Without vs. With exhibits of subtle UI/UX decisions nobody notices until one is missing.',
    badge: `${EXHIBITS.length} interactive exhibits`,
    isHome: true,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};

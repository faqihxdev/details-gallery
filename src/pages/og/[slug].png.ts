import type { APIRoute, GetStaticPaths } from 'astro';
import { EXHIBITS } from '@/exhibits/registry';
import { getCardTheme } from '@/exhibits/card-theme';
import type { ExhibitMeta } from '@/exhibits/types';
import { renderOgPng } from '@/lib/og';

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  EXHIBITS.map((exhibit) => ({
    params: { slug: exhibit.slug },
    props: { exhibit },
  }));

export const GET: APIRoute = async ({ props }) => {
  const { exhibit } = props as { exhibit: ExhibitMeta };

  const theme = getCardTheme(exhibit);
  const png = await renderOgPng({
    title: exhibit.title,
    subtitle: exhibit.medium,
    description: exhibit.cardSummary,
    badge: exhibit.category,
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

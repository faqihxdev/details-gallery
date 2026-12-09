import type { APIRoute } from 'astro';
import { llmsText } from '@/docs/skill';

export const GET: APIRoute = ({ site }) =>
  new Response(llmsText(site ?? new URL('https://details.gallery')), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });

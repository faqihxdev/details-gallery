import type { APIRoute } from 'astro';
import { skillMarkdown } from '@/docs/skill';

export const GET: APIRoute = ({ site }) =>
  new Response(skillMarkdown(site ?? new URL('https://details.gallery')), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });

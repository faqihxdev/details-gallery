import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

export const prerender = true;

/** The favicon's cards on the mat, for a phone's home screen, which shows no transparency. */
export const GET: APIRoute = async () => {
  const favicon = await readFile(resolve(process.cwd(), 'public/favicon.svg'), 'utf8');
  const inner = favicon.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <rect width="180" height="180" fill="#142320"/>
  <svg x="22" y="20" width="136" height="136" viewBox="0 0 32 32">${inner}</svg>
</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 180 } }).render().asPng();
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
};

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

interface OgCardOptions {
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  accent?: string;
  accentHi?: string;
  isHome?: boolean;
}

type SatoriFonts = Parameters<typeof satori>[1]['fonts'];

let cachedFonts: SatoriFonts | null = null;

async function loadFonts(): Promise<SatoriFonts> {
  if (cachedFonts) return cachedFonts;

  const root = process.cwd();
  const [sansRegular, sansSemiBold, sansBold, monoMedium] = await Promise.all([
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-400-normal.woff',
      ),
    ),
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-600-normal.woff',
      ),
    ),
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-700-normal.woff',
      ),
    ),
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff',
      ),
    ),
  ]);

  cachedFonts = [
    { name: 'Instrument Sans', data: sansRegular, weight: 400, style: 'normal' },
    { name: 'Instrument Sans', data: sansSemiBold, weight: 600, style: 'normal' },
    { name: 'Instrument Sans', data: sansBold, weight: 700, style: 'normal' },
    { name: 'IBM Plex Mono', data: monoMedium, weight: 500, style: 'normal' },
  ];
  return cachedFonts;
}

export async function renderOgPng(options: OgCardOptions): Promise<Uint8Array> {
  const fonts = await loadFonts();
  const accent = options.accent ?? '#0fae6b';
  const accentHi = options.accentHi ?? '#62e2a7';

  const markup = {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        backgroundColor: '#121b1a',
        color: '#e9f2ee',
        padding: '48px 56px',
        fontFamily: 'Instrument Sans',
        border: '3px dashed rgba(198, 221, 210, 0.35)',
      },
      children: [
        // Top bar: wordmark + category badge
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'baseline',
                    fontSize: '34px',
                    fontWeight: 700,
                    letterSpacing: '-0.035em',
                    color: '#f2f8f5',
                  },
                  children: ['details.gallery'],
                },
              },
              options.badge
                ? {
                    type: 'div',
                    props: {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        padding: '8px 16px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        border: '1.5px solid rgba(255, 255, 255, 0.16)',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: '18px',
                        fontWeight: 500,
                        color: accentHi,
                      },
                      children: options.badge,
                    },
                  }
                : null,
            ].filter(Boolean),
          },
        },

        // Center satin module card
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxSizing: 'border-box',
              backgroundColor: '#ffffff',
              border: `3px solid ${accent}`,
              borderRadius: '22px',
              padding: '44px 48px',
              gap: '14px',
              boxShadow: '0 20px 44px rgba(0, 0, 0, 0.45)',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: options.isHome ? '68px' : '64px',
                    fontWeight: 700,
                    lineHeight: 1.05,
                    letterSpacing: '-0.035em',
                    color: '#191a1c',
                  },
                  children: options.title,
                },
              },
              options.subtitle
                ? {
                    type: 'div',
                    props: {
                      style: {
                        fontSize: '23px',
                        color: '#57595e',
                      },
                      children: options.subtitle,
                    },
                  }
                : null,
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '27px',
                    lineHeight: 1.4,
                    color: '#191a1c',
                    marginTop: '6px',
                  },
                  children: options.description,
                },
              },
            ].filter(Boolean),
          },
        },

        // Footer bar: Without vs With legend + URL
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              fontSize: '21px',
              color: '#a9bcb4',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '28px',
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: { display: 'flex', alignItems: 'center', gap: '10px' },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                width: '13px',
                                height: '13px',
                                borderRadius: '999px',
                                border: '2px solid #9aa8a2',
                              },
                            },
                          },
                          'Without',
                        ],
                      },
                    },
                    {
                      type: 'div',
                      props: {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          color: '#ffffff',
                          fontWeight: 600,
                        },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                width: '13px',
                                height: '13px',
                                borderRadius: '999px',
                                backgroundColor: accent,
                              },
                            },
                          },
                          'With',
                        ],
                      },
                    },
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: 'IBM Plex Mono',
                    fontSize: '18px',
                    fontWeight: 500,
                    color: '#a9bcb4',
                  },
                  children: 'details.gallery',
                },
              },
            ],
          },
        },
      ],
    },
  };

  const svg = await satori(markup as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  return resvg.render().asPng();
}

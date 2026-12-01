import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

interface OgCardOptions {
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  isHome?: boolean;
}

type SatoriFonts = Parameters<typeof satori>[1]['fonts'];

let cachedFonts: SatoriFonts | null = null;

async function loadFonts(): Promise<SatoriFonts> {
  if (cachedFonts) return cachedFonts;

  const root = process.cwd();
  const [displayBold, bodyRegular, bodyBold] = await Promise.all([
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff',
      ),
    ),
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff',
      ),
    ),
    readFile(
      resolve(
        root,
        'node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff',
      ),
    ),
  ]);

  cachedFonts = [
    { name: 'Bricolage Grotesque', data: displayBold, weight: 700, style: 'normal' },
    { name: 'Atkinson Hyperlegible', data: bodyRegular, weight: 400, style: 'normal' },
    { name: 'Atkinson Hyperlegible', data: bodyBold, weight: 700, style: 'normal' },
  ];
  return cachedFonts;
}

export async function renderOgPng(options: OgCardOptions): Promise<Uint8Array> {
  const fonts = await loadFonts();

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
        backgroundColor: '#e7e8e4',
        color: '#24272c',
        padding: '48px 56px',
        fontFamily: 'Atkinson Hyperlegible',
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
                    fontFamily: 'Bricolage Grotesque',
                    fontSize: '34px',
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    color: '#24272c',
                  },
                  children: [
                    'details',
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '10px',
                          height: '10px',
                          borderRadius: '999px',
                          backgroundColor: '#d6392a',
                          marginLeft: '4px',
                          marginRight: '4px',
                        },
                      },
                    },
                    'gallery',
                  ],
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
                        backgroundColor: '#ffffff',
                        border: '1.5px solid #c9ccc5',
                        fontSize: '20px',
                        color: '#5c6169',
                      },
                      children: options.badge,
                    },
                  }
                : null,
            ].filter(Boolean),
          },
        },

        // Center plinth card
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxSizing: 'border-box',
              backgroundColor: '#ffffff',
              border: '1.5px solid #c9ccc5',
              borderRadius: '20px',
              padding: '44px 48px',
              gap: '16px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontFamily: 'Bricolage Grotesque',
                    fontSize: options.isHome ? '72px' : '64px',
                    fontWeight: 700,
                    lineHeight: 1.05,
                    letterSpacing: '-0.03em',
                    color: '#24272c',
                  },
                  children: options.title,
                },
              },
              options.subtitle
                ? {
                    type: 'div',
                    props: {
                      style: {
                        fontSize: '24px',
                        color: '#5c6169',
                      },
                      children: options.subtitle,
                    },
                  }
                : null,
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '28px',
                    lineHeight: 1.4,
                    color: '#24272c',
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
              fontSize: '22px',
              color: '#5c6169',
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
                                width: '14px',
                                height: '14px',
                                borderRadius: '999px',
                                border: '2px solid #5c6169',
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
                          color: '#24272c',
                          fontWeight: 700,
                        },
                        children: [
                          {
                            type: 'div',
                            props: {
                              style: {
                                width: '14px',
                                height: '14px',
                                borderRadius: '999px',
                                backgroundColor: '#d6392a',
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
                    fontSize: '20px',
                    color: '#5c6169',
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

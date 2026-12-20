import { RANKED } from '@/cards/deck';
import type { CardFamily } from '@/cards/types';
import { ACCESS, DOC_SECTIONS, FAMILIES, PAGES } from './site';

const FAMILY_ORDER = Object.keys(FAMILIES) as CardFamily[];

/** /SKILL.md: every card and the Access floor, as a skill a coding agent can install. */
export function skillMarkdown(site: URL): string {
  const url = (path: string) => new URL(path, site).href;
  const lines: string[] = [
    '---',
    'name: ui-details',
    'description: Small interface details that make an app act on what people mean, show what it is doing and keep its controls within reach, from details.gallery. Use when designing, building or reviewing interactive UI, such as menus, forms, buttons, dialogs, lists, loading states, motion and phone layouts.',
    '---',
    '',
    '# UI details',
    '',
    `Use this when you build or review an interactive interface. It comes from ${url('/')}, where every detail below can be tried side by side: once built the common way, once with the detail.`,
    '',
    '## The test',
    '',
    'Each detail below is one of these kinds:',
    '',
    ...FAMILY_ORDER.map((family) => `- **${FAMILIES[family].title}**: ${FAMILIES[family].test}`),
    '',
    'For each interaction you build, ask what else the input could mean, and whether the app picks the meaning the person had. For each wait or change, ask whether the app shows what it is doing, at the moment it helps. For each screen on a phone, ask whether its main actions sit within reach of the thumb holding it.',
    '',
    '## The floor',
    '',
    'Check these first. Every detail below assumes them.',
    '',
    ...ACCESS.map((item) => `- [ ] **${item.title}**: ${item.rule} ${item.why}`),
  ];

  for (const family of FAMILY_ORDER) {
    lines.push('', `## ${FAMILIES[family].title}`, '', FAMILIES[family].test);
    for (const card of RANKED.filter((item) => item.family === family)) {
      lines.push(
        '',
        `### ${card.title}`,
        '',
        card.cardSummary,
        '',
        `- Do: ${card.doRule}`,
        `- Don’t: ${card.dontRule}`,
        `- Try it: ${url(`/details/${card.slug}`)}`,
      );
    }
  }

  lines.push(
    '',
    '## Reviewing an interface',
    '',
    '1. Check the floor.',
    '2. Go through each interaction and look for an input the app takes literally when the person meant something else.',
    '3. Go through each wait, save and change, and look for one the app hides, overstates or shows too late.',
    '4. Go through each phone screen held in one hand, and look for a main action the thumb cannot reach without shifting the grip.',
    '5. Fix what you find with the details above, and name the detail in your summary.',
    '',
  );
  return lines.join('\n');
}

/** /llms.txt: the site in plain text, for agents that start there. */
export function llmsText(site: URL): string {
  const url = (path: string) => new URL(path, site).href;
  return [
    '# details.gallery',
    '',
    '> Small interface details, felt side by side. Each card shows one detail twice: built the common way, and done right.',
    '',
    `- [SKILL.md](${url('/SKILL.md')}): every detail and the accessibility floor, as a skill for coding agents.`,
    '',
    '## Pages',
    '',
    ...PAGES.map((page) => `- [${page.title}](${url(page.href)}): ${page.summary}`),
    ...DOC_SECTIONS.map((section) => `- [${section.title}](${url(`/docs#${section.id}`)}): ${section.summary}`),
    '',
    '## Cards',
    '',
    ...RANKED.map((card) => `- [${card.title}](${url(`/details/${card.slug}`)}): ${card.cardSummary}`),
    '',
  ].join('\n');
}

import { RANKED } from '@/cards/deck';
import { SKILL_GROUPS } from '@/cards/types';
import { RULES } from './rules';
import { ACCESS, DOC_SECTIONS, PAGES } from './site';

/** /SKILL.md: every card, the rules without one and the Access floor, as a skill a coding agent can install. */
export function skillMarkdown(site: URL): string {
  const url = (path: string) => new URL(path, site).href;
  const lines: string[] = [
    '---',
    'name: ui-details',
    'description: Rules that make interactive UI act on what people mean, show what it is doing and work from mouse, touch and keyboard alike, from details.gallery. Use when designing, building or reviewing forms, buttons, dialogs, menus, lists, loading states, motion or phone layouts.',
    '---',
    '',
    '# UI details',
    '',
    'Build it right the first time. Before you write a screen, meet the floor, then find the groups below that match what the screen has and follow every rule in them. Each rule says what to do, then the usual way it goes wrong. A linked name opens a live demo of both.',
    '',
    '## The floor',
    '',
    'Every screen meets these.',
    '',
    ...ACCESS.map((item) => `- [ ] **${item.title}**: ${item.rule}`),
  ];

  for (const group of SKILL_GROUPS) {
    lines.push('', `## ${group}`, '');
    for (const card of RANKED.filter((item) => item.group === group)) {
      lines.push(`- **[${card.title}](${url(`/details/${card.slug}`)})**: ${card.doRule} _Don’t:_ ${card.dontRule}`);
    }
    for (const rule of RULES.filter((item) => item.group === group)) {
      lines.push(`- **${rule.title}**: ${rule.doRule} _Don’t:_ ${rule.dontRule}`);
    }
  }

  lines.push(
    '',
    '## Reviewing an interface',
    '',
    '1. Check the floor.',
    '2. Match each screen to the groups above and check every rule in them.',
    '3. Then look past the rules: an input the app takes literally when the person meant something else, a wait or change it hides or shows too late, a main action out of the thumb’s reach on a phone, an action that works from only one of mouse, touch and keyboard.',
    '4. Name the rule behind each fix in your summary.',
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
    ...DOC_SECTIONS.filter((section) => 'summary' in section).map((section) => `- [${section.title}](${url(`/docs#${section.id}`)}): ${section.summary}`),
    '',
    '## Cards',
    '',
    ...RANKED.map((card) => `- [${card.title}](${url(`/details/${card.slug}`)}): ${card.cardSummary}`),
    '',
  ].join('\n');
}

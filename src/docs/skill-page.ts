import { Marked } from 'marked';
import { skillMarkdown } from './skill';

interface SkillSection {
  id: string;
  title: string;
  html: string;
}

export interface SkillPage {
  name: string;
  description: string;
  raw: string;
  intro: string;
  sections: SkillSection[];
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** /skill: the same Markdown as /SKILL.md, rendered as a reading page, one section per `##`. */
export function skillPage(site: URL): SkillPage {
  const markdown = skillMarkdown(site);
  const front = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
  if (!front) throw new Error('SKILL.md has no front matter.');
  const field = (key: string) => new RegExp(`^${key}: (.*)$`, 'm').exec(front[1])?.[1] ?? '';

  const marked = new Marked({
    gfm: true,
    // Links to this site stay on it, so the page also works on a local server.
    walkTokens(token) {
      if (token.type === 'link' && token.href.startsWith(site.origin)) {
        token.href = token.href.slice(site.origin.length) || '/';
      }
    },
    renderer: {
      checkbox: () => '<span class="tx-check" aria-hidden="true"></span>',
      // A rule that names a tag, such as <textarea>, shows it and never makes one.
      html: ({ text }) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
    },
  });
  const html = (text: string) => marked.parse(text, { async: false });

  const body = markdown.slice(front[0].length).replace(/^\s*# .*\n/, '');
  const [intro, ...parts] = body.split(/^## /m);
  return {
    name: field('name'),
    description: field('description'),
    raw: markdown,
    intro: html(intro),
    sections: parts.map((part) => {
      const [title, ...rest] = part.split('\n');
      return { id: slug(title), title, html: html(rest.join('\n')) };
    }),
  };
}

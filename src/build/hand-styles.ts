import type { AstroIntegration } from 'astro';

/**
 * Rewrites interactive pseudo-classes in demo stylesheets at build time so src/lib/hand.ts
 * can drive hover, press and focus looks through data attributes without mutating live
 * CSSOM rules when a card opens.
 */

const STATES = {
  hover: 'data-hand-over',
  active: 'data-hand-down',
  'focus-visible': 'data-hand-focus',
} as const;

const GROUP_AT_RULE = /^@(?:media|supports|container|layer|scope)\b/i;
const HOVER_MEDIA_RE = /\(\s*hover\s*:\s*hover\s*\)/i;
const HOVER_ONLY_RE = /^@media\s+(?:\(\s*(?:hover\s*:\s*hover|pointer\s*:\s*fine)\s*\)(?:\s+and\s+)?)+$/i;

/** Replaces pseudo-classes in a selector string, skipping quoted attribute values. */
function replacePseudos(
  selector: string,
  map: (pseudo: string, name: keyof typeof STATES) => string,
): string {
  let out = '';
  let i = 0;
  let quote = '';
  while (i < selector.length) {
    const ch = selector[i]!;
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < selector.length) {
        out += selector[i + 1]!;
        i += 2;
        continue;
      }
      if (ch === quote) quote = '';
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === ':') {
      const rest = selector.slice(i);
      const match = /^:(hover|active|focus-visible)(?![\w-])/.exec(rest);
      if (match) {
        const name = match[1] as keyof typeof STATES;
        out += map(match[0], name);
        i += match[0].length;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return out;
}

/** Splits a selector list on top-level commas, ignoring commas inside (...) or [...] or quotes. */
function splitSelectors(list: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let parens = 0;
  let brackets = 0;
  let quote = '';
  for (let i = 0; i < list.length; i++) {
    const ch = list[i]!;
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') parens += 1;
    else if (ch === ')') parens = Math.max(0, parens - 1);
    else if (ch === '[') brackets += 1;
    else if (ch === ']') brackets = Math.max(0, brackets - 1);
    else if (ch === ',' && parens === 0 && brackets === 0) {
      parts.push(list.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(list.slice(start));
  return parts;
}

const teachAll = (selector: string): string =>
  replacePseudos(selector, (pseudo, name) => `:is(${pseudo}, [${STATES[name]}])`);

const teachNonHover = (selector: string): string =>
  replacePseudos(selector, (pseudo, name) =>
    name === 'hover' ? pseudo : `:is(${pseudo}, [${STATES[name]}])`,
  );

function teachHandHover(selectorList: string): string {
  return splitSelectors(selectorList)
    .map((raw) => {
      const lead = raw.match(/^\s*/)?.[0] ?? '';
      const trimmed = raw.trim();
      let hadHover = false;
      const rewritten = replacePseudos(trimmed, (pseudo, name) => {
        if (name === 'hover') {
          hadHover = true;
          return `[${STATES.hover}]`;
        }
        return `:is(${pseudo}, [${STATES[name]}])`;
      });
      return lead + (hadHover ? rewritten : `:where(html[data-hand-hover]) ${rewritten}`);
    })
    .join(',');
}

/** Finds the index of the closing brace matching the opening brace at `openIdx`. */
function findBlockEnd(css: string, openIdx: number): number {
  let depth = 1;
  let quote = '';
  for (let i = openIdx + 1; i < css.length; i++) {
    const ch = css[i]!;
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) return css.length - 1;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return css.length - 1;
}

function transformList(
  css: string,
  mode: 'normal' | 'in-hover-media' | 'hand-hover-copy',
  filterSelector?: (selector: string) => boolean,
): string {
  let out = '';
  let i = 0;

  while (i < css.length) {
    // Copy leading whitespace and comments verbatim.
    let start = i;
    while (i < css.length) {
      const ch = css[i]!;
      if (/\s/.test(ch)) {
        i += 1;
      } else if (ch === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end < 0 ? css.length : end + 2;
      } else {
        break;
      }
    }
    const trivia = css.slice(start, i);
    if (i >= css.length) {
      out += trivia;
      break;
    }

    // Scan prelude until '{' or ';', respecting comments, quotes and parentheses.
    const preludeStart = i;
    let parens = 0;
    let quote = '';
    let delim = '';
    while (i < css.length) {
      const ch = css[i]!;
      if (quote) {
        if (ch === '\\') i += 2;
        else {
          if (ch === quote) quote = '';
          i += 1;
        }
        continue;
      }
      if (ch === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end < 0 ? css.length : end + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        i += 1;
        continue;
      }
      if (ch === '(') parens += 1;
      else if (ch === ')') parens = Math.max(0, parens - 1);
      else if (parens === 0 && (ch === '{' || ch === ';')) {
        delim = ch;
        break;
      }
      i += 1;
    }

    if (delim === ';') {
      if (mode !== 'hand-hover-copy') out += trivia + css.slice(preludeStart, i + 1);
      i += 1;
      continue;
    }
    if (delim !== '{') {
      if (mode !== 'hand-hover-copy') out += trivia + css.slice(preludeStart);
      break;
    }

    const rawPrelude = css.slice(preludeStart, i);
    const prelude = rawPrelude.trim();
    const closeIdx = findBlockEnd(css, i);
    const body = css.slice(i + 1, closeIdx);
    i = closeIdx + 1;

    if (prelude.startsWith('@')) {
      if (!GROUP_AT_RULE.test(prelude)) {
        if (mode !== 'hand-hover-copy') out += `${trivia}${rawPrelude}{${body}}`;
        continue;
      }
      if (mode !== 'hand-hover-copy' && /^@media\b/i.test(prelude) && HOVER_MEDIA_RE.test(prelude)) {
        const kept = transformList(body, 'in-hover-media', filterSelector);
        const copyBody = transformList(body, 'hand-hover-copy', filterSelector).trim();
        out += `${trivia}${rawPrelude}{${kept}}`;
        if (copyBody) {
          if (HOVER_ONLY_RE.test(prelude)) {
            out += `\n${copyBody}`;
          } else {
            const loose = prelude.replace(/\(\s*(?:hover\s*:\s*hover|pointer\s*:\s*fine)\s*\)/gi, '(min-width: 0px)');
            out += `\n${loose}{${copyBody}}`;
          }
        }
        continue;
      }
      const inner = transformList(body, mode, filterSelector);
      if (mode === 'hand-hover-copy') {
        if (inner.trim()) out += `${rawPrelude}{${inner}}`;
      } else {
        out += `${trivia}${rawPrelude}{${inner}}`;
      }
      continue;
    }

    const allowed = !filterSelector || filterSelector(prelude);
    if (mode === 'hand-hover-copy') {
      if (!allowed || prelude.includes('data-hand-')) continue;
      out += `\n${teachHandHover(prelude)}{${body}}`;
      continue;
    }

    if (!allowed || prelude.includes('data-hand-')) {
      out += `${trivia}${rawPrelude}{${body}}`;
      continue;
    }

    const nextPrelude = mode === 'in-hover-media' ? teachNonHover(rawPrelude) : teachAll(rawPrelude);
    out += `${trivia}${nextPrelude}{${body}}`;
  }

  return out;
}

function selectorFilterFor(id: string): ((selector: string) => boolean) | null | undefined {
  const clean = id.replaceAll('\\', '/');
  const [path] = clean.split('?');
  if (!path) return undefined;
  if (path.endsWith('/src/styles/base.css') || path.endsWith('/src/styles/pair.css') || path.endsWith('/src/styles/kit.css')) {
    return null;
  }
  if (path.endsWith('/src/styles/mat.css')) {
    // Only tray chips inside a demo can be hovered, pressed or focused by the hand.
    return (selector) => selector.includes('.pm-chip');
  }
  if (
    /\/src\/(?:cards|components)\//.test(path) &&
    !path.endsWith('/mini.css') &&
    (path.endsWith('.css') || clean.includes('type=style'))
  ) {
    return null;
  }
  return undefined;
}

export function handStyles(): AstroIntegration {
  return {
    name: 'hand-styles',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'hand-styles:transform',
                transform(code, id) {
                  const filter = selectorFilterFor(id);
                  if (filter === undefined) return null;
                  if (!/:(?:hover|active|focus-visible)(?![\w-])/.test(code) && !HOVER_MEDIA_RE.test(code)) {
                    return null;
                  }
                  const transformed = transformList(code, 'normal', filter ?? undefined);
                  return transformed === code ? null : { code: transformed, map: null };
                },
              },
            ],
          },
        });
      },
    },
  };
}

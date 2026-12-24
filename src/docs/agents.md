Everything on this site is also written up for coding agents, as a skill: one Markdown file an agent reads when it builds or reviews an interface.

### What it holds

- The accessibility floor every screen meets, as a checklist.
- Every card's rule in one line: what to do, the usual way it goes wrong, and a link to try it. A few more rules have no card. All of them are grouped by what is being built (forms, buttons, dialogs and menus, pages and lists, loading, motion), so an agent reads only the groups its screen needs.
- A short way to review an interface.

The skill is built from the same files as the site, so it changes whenever a card does.

### Installing it

For Claude Code, save it as a project skill:

```sh
mkdir -p .claude/skills/ui-details
curl -o .claude/skills/ui-details/SKILL.md https://details.gallery/SKILL.md
```

Other agents can read [/SKILL.md](/SKILL.md) directly. To read it yourself, open [the skill as a page](/skill). [/llms.txt](/llms.txt) lists every page and card in plain text, for agents that start there.

Everything on this site is also written up for coding agents, as a skill: one Markdown file an agent reads when it builds or reviews an interface.

### What it holds

- The kinds of detail: intent, feedback and layout, so the agent looks for the gap between what a person means and what the app does, and for controls out of reach.
- The accessibility floor every card assumes, as a checklist.
- Every card's rule, with what to do and what not to do, and a link to try it.

The skill is built from the same files as the site, so it changes whenever a card does.

### Installing it

For Claude Code, save it as a project skill:

```sh
mkdir -p .claude/skills/ui-details
curl -o .claude/skills/ui-details/SKILL.md https://details.gallery/SKILL.md
```

Other agents can read [/SKILL.md](/SKILL.md) directly. To read it yourself, open [the skill as a page](/skill). [/llms.txt](/llms.txt) lists every page and card in plain text, for agents that start there.

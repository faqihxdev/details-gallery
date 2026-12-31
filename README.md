# <img src="public/favicon.svg" width="24" height="24" alt="" /> details.gallery

A gallery of small interface details, each shown twice: built the common way, and done right. A demo plays on both, then the cards are yours to try. Coding agents get the same details as a skill file.

Live at [details.gallery](https://details.gallery) as static files, with no server code, accounts or tracking.  
[Demo](#demo) · [Architecture](#architecture) · [Highlights](#engineering-highlights) · [Quick start](#quick-start) · [Agent skill](#agent-skill) · [Checks](.github/workflows/check.yml)

<a id="demo"></a>

<img alt="The pointer crosses the deck, and each card it passes rises and lights up. Safe triangle opens into its Without and With cards, and its demo plays. In the Without card, moving straight from Fruit to Passionfruit opens Bakery on the way and picks Focaccia. In the With card the same path keeps Fruit open and picks Passionfruit. Then the pair folds back into the deck." src="docs/images/demo.webp" />

## Architecture

A card is one folder. The build collects the folders, orders them by a single ranked list and writes the site, the share images and the agent skill from the same source, so they cannot disagree. Two checks stand between a card and a release.

<img alt="Architecture: card folders pass the deck check into the Astro build, the built pages pass the page check in headless Chrome, and pnpm ship deploys them to Cloudflare Workers, where people open the cards and agents read SKILL.md" src="docs/images/architecture.svg" />

## Engineering highlights

| Area | Implementation |
| --- | --- |
| **Self-registering cards** | `import.meta.glob` finds each folder in `src/cards`, and the folder's name is the card's slug. Adding a card touches one shared line, its place in `RANKING` in `src/cards/deck.ts`. |
| **Deck check** | `src/cards/check.ts` stops the build when a card has no page, demo, miniature or skill group, when its colour is under 0.06 from another card's in OKLab, or when it is drawn with something that slows the deck, such as a filter or a blend mode. |
| **Page check** | `scripts/prove.mjs` opens every built page in headless Chrome at two widths. It fails on errors, content that is too wide, dead links and demos that never start. |
| **One source for people and agents** | `/SKILL.md`, `/skill` and `/llms.txt` are generated from the same `meta.ts` files as the card pages. |
| **Share images** | The build opens the finished deck in headless Chrome and photographs its real cards, one picture for each page. They are drawn again only when the deck changes, which takes about 40 seconds. Any other build takes about 7. |

## Quick start

Needs **Node 24**, **pnpm 11** and, for the build and the page check, **Google Chrome**.

```sh
pnpm install
pnpm dev
```

Opens on <http://localhost:4321>.

## Agent skill

For Claude Code, save the skill in your project:

```sh
curl --create-dirs -o .claude/skills/ui-details/SKILL.md https://details.gallery/SKILL.md
```

Other agents can read [SKILL.md](https://details.gallery/SKILL.md) directly.

<details>
<summary><strong>Commands</strong>: check, prove and deploy</summary>

| Command | What it does |
| --- | --- |
| `pnpm check` | Types, lint, dead code, the build and the page check. |
| `pnpm check:code` | The quick part of that, without the build. |
| `pnpm prove [slug or page ...]` | The page check alone, on the last build. `--shots <folder>` saves screenshots, and `--play` plays every demo to its end. |
| `pnpm perf [load, deck or open]` | How fast the last build loads and runs, on a simulated phone and a desktop. `--against <folder>` compares it with another build. |
| `pnpm ship` | Runs `pnpm check`, then deploys to Cloudflare Workers. |

Set `CHROME_PATH` to use another Chromium browser.

</details>

<details>
<summary><strong>Adding a card</strong>: the tests and the files</summary>

A detail becomes a card when you get it at a glance, builders usually miss it, it makes a real difference, it fits in one card, it is about the interface and not the content, the idea travels to other controls, and the With version is one you would build. [card-scores.md](docs/card-scores.md) explains each test, and holds the scores and the queue.

| File | Holds |
| --- | --- |
| `src/cards/<slug>/meta.ts` | Title, rules, principles, accessibility notes, colour and skill group |
| `src/cards/<slug>/Demo.svelte` | The Without and With pair |
| `src/cards/<slug>/demo.ts` | The demo that plays on both cards |
| `src/cards/<slug>/mini.ts`, `mini.css` | The miniature on the deck and its loop |
| `src/pages/details/<slug>.astro` | The card's page |
| `src/cards/deck.ts` | One line, the card's rank |

[AGENTS.md](AGENTS.md) has the full steps, and the [design language](https://details.gallery/design-language) has the rules for words, colour, type and motion.

</details>

## Credits

Sounds are cut from [Casino Audio](https://kenney.nl/assets/casino-audio) and [RPG Audio](https://kenney.nl/assets/rpg-audio) by Kenney (CC0). Type is Instrument Sans, League Spartan and IBM Plex Mono (SIL Open Font License).

## License

[MIT](LICENSE).

# details.gallery

A gallery of small interface details, each shown without and with, for people and coding agents who build screens. The owner's own project, live at https://details.gallery. Astro static site with Svelte 5 islands, built with pnpm.

## Run

`pnpm install`, then `pnpm dev` on port 4321. Leave a server already on 4321 alone, since it may be the owner's, and pass `--port` with a free one. No secrets and no stored data.

## Check

`pnpm check` and `pnpm build` must pass. The build takes about 4 minutes and stops on a broken deck (`src/cards/check.ts`).

## Prove

No scripted proof path yet. Drive the changed pages in headless Chrome at 1440 and 390 wide: the Without and With pair does what the card says, with no console errors and no sideways overflow. For a new card, also look at its miniature and its place on the home page.

## Ship

- **Delivery:** no remote. A builder commits on its own branch in a worktree and gets its review there, and the orchestrator merges it into `master`.
- **Release:** not released.
- **Deploy:** without asking, once a batch is merged and proven, then report: `pnpm build` then `pnpm dlx wrangler@4 deploy`, never with `--force`. Cloudflare Workers static assets serve `dist` (`wrangler.jsonc`), with `public/_headers` applied.
- **Live check:** changed pages return 200, and `/SKILL.md` and the home page list every card in the deck.
- **Rollback:** `pnpm dlx wrangler@4 rollback <version-id>`.
- **Watch:** nothing collects errors or usage.

## Exceptions

None.

## Where things are

The rules for words, colour, type, shape, motion and sound are at `/design-language` (`src/pages/design-language.astro`). New work follows them.
`/about` and `/docs` are written in Markdown in `src/docs/`. `/SKILL.md` and `/llms.txt` are generated from the cards and the Access floor in `src/docs/site.ts` (`src/docs/skill.ts`). `/skill` shows the same Markdown as a page (`src/docs/skill-page.ts`).
The queue of cards to build is Candidates in `docs/card-scores.md`. Other backlog items go in `docs/roadmap.md`.

## Adding a card

2026-12-09
A detail gets a card only if it passes the four tests in `/docs#choosing`: you can see it, builders miss it unless told, it makes a real difference, and it fits in a card. `docs/card-scores.md` has the owner's calls on borderline examples; match new candidates against them. Copy the closest existing card and change it. A card is:
1. `src/cards/<slug>/meta.ts`: title, category, `family` (Intent, Feedback, Layout, Input, or a new kind added to `CardFamily` and `FAMILIES`), copy, accessibility notes and `colour`. Any colour that keeps the colour rules works. Try it in the "Try a colour" field on `/design-language`.
2. `src/cards/<slug>/Demo.svelte`: the Without and With pair, and the components it uses.
3. `src/cards/deck.ts`: import the meta and place it in `RANKED` by its scores in `docs/card-scores.md`. Add the slug to one group in `SKILL_GROUPS` (`src/docs/site.ts`), by what is being built when the detail matters. The skill shows the card's `doRule` and `dontRule` on one line, so write them for an agent building the screen.
4. `src/pages/details/<slug>.astro`: `CardPage` around the Demo.
5. The deck miniature: an entry in `src/cards/minis.ts` and a CSS loop in `src/cards/<slug>/mini.css` with its `--dur`. Parts every miniature shares are in `src/styles/minis.css`. Reduced motion shows the frame at 62% of the loop. If that frame does not show the detail, set `--still` to the fraction that does. Draw it from the parts in Miniatures on `/design-language#shape`: text lines, typed characters, carets and bars are elements with round ends, never a `linear-gradient` stripe, and an icon is one SVG path.

`pnpm build` names anything missing, and any colour too close to another card's.

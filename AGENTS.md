# details.gallery

A gallery of small interface details, each shown without and with, for people and coding agents who build screens. The owner's own project, live at https://details.gallery. Astro static site with Svelte 5 islands, built with pnpm.

## Run

`pnpm install`, then `pnpm dev` on port 4321. Leave a server already on 4321 alone, since it may be the owner's, and pass `--port` with a free one. No secrets and no stored data.

## Check

`pnpm check` runs everything: types, lint, dead code, the build and the page check. It takes about half a minute, or a little over a minute when the share images need drawing: the build photographs the real cards in Chrome (`src/build/share-images.ts`) and keeps the set until the deck changes. `pnpm check:code` is the quick part, without the build. The build stops on a broken deck (`src/cards/check.ts`).

## Prove

`pnpm prove [slug or page ...]` opens the built pages in headless Chrome at 1440 and 390 wide, and fails on errors, sideways overflow, a demo that never starts, a dead link, a filtered deck that scrolls past its last card, or a card missing from the home page, `/SKILL.md` or `/llms.txt`. `--shots <folder>` saves a screenshot of each. `--play` also plays every demo to its end. It cannot tell whether a demo shows the difference: for a new or changed card, watch it at both widths, use its Without and With pair by hand, and look at its miniature.

`pnpm perf` measures loading, the running deck, and opening a card, on a simulated phone and a desktop. To prove a speed change, keep a copy of the old `dist`, build the new one, and run `pnpm perf --against <old dist>` on a quiet machine. Two copies of one build differ by up to about 7%, and blocked time by more, so trust only a difference it marks with `*`.

## Ship

- **Delivery:** `origin` is a public GitHub repository. A builder commits on its own branch in a worktree and gets its review there, and the orchestrator merges it into `master` and pushes. GitHub Actions (`.github/workflows/check.yml`) runs `pnpm check` on pushes to `master` and on pull requests.
- **Release:** not released.
- **Deploy:** without asking, once a batch is merged and proven, then report: `pnpm ship`, which runs the check and then `wrangler deploy`, never with `--force`. Cloudflare Workers static assets serve `dist` (`wrangler.jsonc`), with `public/_headers` applied.
- **Live check:** changed pages return 200, and `/SKILL.md` and the home page list every card in the deck.
- **Rollback:** `pnpm dlx wrangler@4 rollback <version-id>`.
- **Watch:** nothing collects errors or usage, by the owner's choice. (2026-12-24)

## Exceptions

- B9, changes go to `master` without a pull request although the repo has a remote: one owner, and each branch is reviewed before it merges. Revisit when someone else contributes. (2026-12-22)

## Where things are

The rules for words, colour, type, shape, motion and sound are at `/design-language` (`src/pages/design-language.astro`). New work follows them.
`/about` is written in Markdown in `src/docs/about.md`. `/SKILL.md` and `/llms.txt` are generated from the cards and the Access floor in `src/docs/site.ts` (`src/docs/skill.ts`); the skill also takes the rules without a card in `src/docs/rules.ts`. `/skill` shows the same Markdown as a page (`src/docs/skill-page.ts`).
The queue of cards to build is Candidates in `docs/card-scores.md`. Other backlog items are issues on `origin`.

## Adding a card

A detail gets a card only if it passes the seven tests in `docs/card-scores.md`: you get it at a glance, builders miss it unless told, it makes a real difference, it fits in a card, it is in the interface and not the content, the idea travels beyond that one control, and you would build the With version. The card is the idea, and its demo is the best example of it. A detail worth getting right that fails as a card is a rule in `src/docs/rules.ts`. The same file has the owner's calls on borderline examples; match new candidates against them. Copy the closest existing card and change it. The folder's name is the card's slug. A card is:
1. `src/cards/<slug>/meta.ts`: title, category, copy, `principles` (one or two from `src/docs/principles.ts`, or none if none truly explains it), accessibility notes, `colour`, and `group`, its place in the skill by what is being built when the detail matters. The skill shows `doRule` and `dontRule` on one line, so write them for an agent building the screen. Any colour that keeps the colour rules works. Try it in the "Try a colour" field on `/design-language`.
2. `src/cards/<slug>/Demo.svelte`: the Without and With pair, each in a `PairCard` (`src/components/PairCard.svelte`), which draws the frame and the With card's switch, and the components it uses. Over the pair, `Tray` (`src/components/Tray.svelte`) holds Play demo and any settings for both cards.
   `src/cards/<slug>/demo.ts` is the demo, which starts by itself when the page opens and plays again from Play demo: `play` runs on the Without card, then on the With card, through the real controls and the events in `src/lib/hand.ts`. It does the same thing on both, as one person would, in 3 to 10 seconds a side. It ends with its last action, since the tray leaves the time to read. No card acts itself out any other way.
3. The deck miniature: its markup in `src/cards/<slug>/mini.ts` and a CSS loop in `src/cards/<slug>/mini.css` with its `--dur`, styling `.pm-mini.mini-<slug>`. Keyframe names start with `pm-<slug>-`. Parts every miniature shares are in `src/styles/minis.css`. Reduced motion shows the frame at 62% of the loop. If that frame does not show the detail, set `--still` to the fraction that does. Draw it from the parts in Miniatures on `/design-language#shape`: text lines, typed characters, carets and bars are elements with round ends, never a `linear-gradient` stripe, and an icon is one SVG path. Draw icons, typed characters and the cursor inline with `src/cards/mini-parts.ts`: the build stops on a `data:image/svg+xml` picture in a miniature's CSS. Animate only `transform` and `opacity`, which Chrome runs without the main thread. Animate a `transform` on an HTML wrapper rather than on an `<svg>` or its parts, since Chrome runs SVG transforms on the main thread on sharp screens. Fade a second layer in for a change of colour or shadow, slide inside a clip for a change of size, and step a row of equal blocks along in a clip for typing. The build stops on any other property, and on a blend mode, a filter or a gradient of more than 8 colours in a miniature, `deck.css` or `finish.css`.
4. `src/pages/details/<slug>.astro`: `CardPage` around the Demo.
5. One line in a file every card shares: the slug in `RANKING` in `src/cards/deck.ts`, by its scores in `docs/card-scores.md`.

`pnpm build` names anything missing, and any colour too close to another card's.

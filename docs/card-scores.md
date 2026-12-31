# Card scores

## The tests

A detail gets a card only if it passes all seven tests. The deck is for the people and agents who build screens, so they get a detail right the first time without being told.
1. **You get it at a glance.** Without and With look or feel different on screen, and anyone can tell why, whether or not they have the problem themselves. A difference that shows only when working from the keyboard fails. A stand-in is fine: a drawn hand for reach, a shown keyboard, a sound. A difference only in the code, a screen reader, or after a setting changes fails.
2. **Builders miss it unless told.** Asked for the screen in plain words, without the detail named, a capable developer or agent would usually leave it out or get it wrong. It fails when the browser gives it for free (a focus ring, a `<label>`) or when anyone would build it anyway (a date field you can type in).
3. **It makes a real difference.** People feel it: a slip avoided, work kept, less waiting, less hunting, or an app that answers the hand and feels alive (owner, 2026-12-24). A difference only developers notice fails.
4. **It fits in a card.** One screen and one person, with nothing to change behind the screen and no long setup.
5. **It is in the interface, not the content.** Both cards hold the same information, and what differs is how the screen reads input, responds, moves or is laid out. It fails when the difference is which facts are shown (a price per 100 ml) or how they are worded (the text of an error or a button). A feature passes when it makes something people already try work (dropping a file just beside its box, Shift-clicking a range) and fails when it adds a control of its own (a Show password button).
6. **The idea travels.** The card is the idea, and its demo is the best example of it. What it teaches holds beyond that one control. It fails when only shops, only chats, only media players or only drag lists would use it, however good it is.
7. **You would build the With version.** It fails when With repairs a design that was a poor choice to begin with (six boxes for a code).

A detail that is right and often missed, but fails 1, 6 or 7, is a rule without a card in `src/docs/rules.ts`. The scores below say how much an agent needs the rule, and order the skill. They do not say how good the card is.

Good products having a detail counts for it, not against it. Sources back a score but are not required. A detail that only repeats a card or another candidate fails.

Any other kind passes: intent, feedback, layout, polish, motion, speed, touch, sound. Contested details pass, with the disagreement in the notes. Most of the deck is one of these:
- **Intent**: the same input could mean two things, and the app acts on the one the person meant. Safe triangle is the model: a pointer crossing another item could mean "open that" or "I am passing through to the submenu".
- **Feedback**: the app shows what it is doing, honestly and at the moment it helps.
- **Motion**: things move because someone did something. The same thing moves to its new place, while different content may cut. Motion fades with repetition: full the first time, then quicker, then gone. How lively it is depends on the app: a bank stays calm where a game can bounce.
- **Layout**: controls sit where hands and eyes can reach them, and stay there. Thumb reach is the model: a main action the thumb holding the phone cannot reach costs a shift of grip on every press.
- **Input**: every action works from a mouse, a touch screen and a keyboard alike. Actions without hover is the model: row buttons that appear only under a mouse never appear on a touch screen.

The floor (`ACCESS` in `src/docs/site.ts`) is checked on every card, and a floor item can still get a card of its own when it passes.

The owner's calls are marked "owner" in "Candidates" and "Left out" below. Match new candidates against them.

## The axes

Every detail that passes is scored 1 to 4 on two axes. Lists run from the top-right corner (Cost 4, Miss 4) outwards, by distance from it. Ties go to the higher Cost, then to the detail whose kind of screen more apps have.

**Cost**: how much worse the experience is without the detail, meaning how often people hit the problem times how bad it is when they do.
1. Barely noticed.
2. Small friction, now and then.
3. Regular friction, or an occasional real loss.
4. Blocks people, loses their work or trust, or shuts some people out.

Losing work scores 4 when an ordinary action loses it (a reload, Back, a timeout) and 3 when it takes a slip (a stray click, a rare clash).

**Miss**: asked for the screen without the detail named, how often a capable developer or agent leaves it out or gets it wrong.
1. Rarely: the platform gives it, or everyone builds it.
2. Sometimes.
3. Often.
4. Nearly always.

## In the deck

Scores are the middle of the three models' scores (2026-12-20). Those marked owner from 2026-12-24 (Room for content, Danger apart, Feedback in place, Tactile controls, No hard cuts, Sliding rows and Stretchy edges) or 2026-12-25 (Show what is ready, Passing hovers, Quiet the rest, Show what changed and Optical alignment) are one model's judgement. `RANKING` in `src/cards/deck.ts` and the skill for agents follow this order. The gallery opens with the owner's picks (`FEATURED`: Safe triangle, Not colour alone, Optical alignment, Scroll memory, Prefetch on intent, Thumb reach, Skeleton screens, Tooltip warmup), then this order.

1. **Kept drafts** (Cost 4, Miss 4; Intent): text lost to a reload, Back or a switch of thread has to be written again; many message boxes keep nothing. [GitHub session-resume](https://github.com/github/session-resume)
2. **Generous hit targets** (Cost 4, Miss 3; Intent): small icons with tiny hit areas get mis-tapped on phones and shut out people with shaky hands; many icon bars still size the target to the glyph.
3. **Actions without hover** (Cost 4, Miss 3; Input): row buttons that show only under the mouse are out of sight on keyboard focus and missing on touch screens; many lists and tables hide them that way.
4. **Not colour alone** (Cost 4, Miss 3; Feedback): red and green dots read the same to about one man in twelve; many status lists and charts rely on colour alone. [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html)
5. **Forgiving inputs** (Cost 4, Miss 3; Intent): a phone or card number rejected for its spaces stops people at the last step of a form; many forms still reject them.
6. **Hoverable popovers** (Cost 4, Miss 3; Intent): a hover card that closes on the way to its own button cannot be used at all; many hover cards close when the pointer leaves the trigger. [WCAG 1.4.13](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
7. **Safe triangle** (Cost 3, Miss 4; Intent): a submenu that closes on a diagonal move is hit on every trip through a nested menu; operating systems do this, many web menus do not.
8. **Drag-safe backdrops** (Cost 3, Miss 4; Intent): selecting text in a dialog and letting go on the shade closes it, so the code or address being copied is lost; a backdrop that closes on `click` cannot tell a drag from a click. Reported against [PrimeVue](https://github.com/primefaces/primevue/issues/2597) in 2022 and still open against [Bluesky](https://github.com/bluesky-social/social-app/issues/6096)
9. **Dirty dialog guard** (Cost 3, Miss 4; Intent): a stray Escape or click outside throws away what was typed in a dialog; Radix, Headless UI and MUI close regardless by default.
10. **Room for errors** (Cost 3, Miss 4; Layout): an error shown as you leave a field grows the form and pushes Save from under the click, so the click is lost; many forms show the message on blur without keeping its room. [Vaadin #5267](https://github.com/vaadin/flow-components/issues/5267)
11. **Back closes previews** (Cost 3, Miss 4; Intent): Back on a full-screen photo leaves the album instead of closing the photo; 37% of shops did not close overlays on Back in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
12. **Keyboard-aware sheets** (Cost 3, Miss 4; Layout; owner): the phone keyboard covers a bottom sheet's field and its button; most sheets stay pinned to the bottom of the layout.
13. **Natural sorting** (Cost 3, Miss 4; Intent): "Lesson 10" sorts between Lesson 1 and Lesson 2; a plain `sort()` or `localeCompare` reads digits as text. [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
14. **Safe file drop** (Cost 3, Miss 4; Intent): a file dropped just outside the drop zone opens over the form and throws away what was typed; most drop zones cancel only drops on themselves. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop)
15. **Room for content** (Cost 3, Miss 4; Layout; owner): tall headers, boxes in boxes and stacked lines leave one item of ten in view on a phone where six would fit. Cut the space that does no work and keep the space that does: gaps between groups, room to tap, readable lines.
16. **Show what is ready** (Cost 3, Miss 4; Speed; owner): one slow part keeps the whole screen blank when everything is awaited together, so what loaded first cannot be used. Each part shows as it arrives, in the place kept for it.
17. **Show what changed** (Cost 3, Miss 4; Feedback; owner): numbers that change while someone looks elsewhere are not seen to have changed. Each changed one glows for a moment.
18. **Passing hovers** (Cost 3, Miss 4; Intent; owner): previews and menus that open the moment the pointer touches them pop up all along its way and cover what it was going to. They open where it slows down or stops.
19. **Undo over confirm** (Cost 3, Miss 3; Intent): people click through confirmations without reading and still lose things; many products still put a dialog before every delete.
20. **Patient validation** (Cost 3, Miss 3; Intent): errors shouting at people while they type are met in almost every form; many forms validate on every key press.
21. **Scroll memory** (Cost 3, Miss 3; Intent): losing your place in a long list is a regular frustration; many single-page apps reset the scroll on Back.
22. **Enabled submit** (Cost 3, Miss 3; Feedback): a greyed-out button that does not say why can leave people stuck; the pattern is common.
23. **Thumb reach** (Cost 3, Miss 3; Layout): a main action at the top of a phone screen means shifting the grip for every press; many apps still put it in the top bar. In 1,333 observations of people using a phone, 49% held it in one hand, and a third of those used the left thumb ([Steven Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php))
24. **Skeleton screens** (Cost 3, Miss 3; Layout): content that jumps as it loads leads to misclicks; most good products now hold the layout.
25. **Soft limits** (Cost 3, Miss 3; Feedback): a field that cuts a paste at its limit loses the end without a word; many forms use a bare `maxlength`. [GOV.UK character count](https://design-system.service.gov.uk/components/character-count/)
26. **State in the address** (Cost 3, Miss 3; Missing feature): Reload and a shared link lose the filters and the sort; many lists keep them only in the page. [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
27. **Instant cached views** (Cost 3, Miss 3; Speed): going back to a list shows it at once and refreshes it quietly. [web.dev](https://web.dev/articles/stale-while-revalidate)
28. **Danger apart** (Cost 3, Miss 3; Intent; owner): Delete beside a button pressed all day is one near miss from a loss. Actions are grouped by kind, and the dangerous one stands apart and looks different.
29. **Feedback in place** (Cost 3, Miss 3; Feedback; owner): a message in the far corner is missed, and does not say which of ten buttons it answers. The answer appears where the person is already looking, on the control they pressed.
30. **Busy buttons** (Cost 4, Miss 2; Intent): a second press can pay twice or post twice; most good products already guard against it.
31. **Optical alignment** (Cost 2, Miss 4; Layout; owner): a label, a count and a play triangle that CSS has centred still look off, because a font’s box is uneven around its letters and a triangle is heavier on one side. In about one font in four the capitals are at least 1 px off at 16 px (1,934 fonts, @capsizecss/metrics, 2026-12-25). An icon that drifts off the first line of a longer text is plain layout, and a rule in `src/docs/rules.ts` (owner, 2026-12-25).
32. **Delayed spinners** (Cost 2, Miss 4; Feedback): a spinner flashing for a moment makes a fast action feel slow; most spinners appear at once.
33. **Interruptible motion** (Cost 2, Miss 4; Intent): a panel that finishes its run before reversing feels sluggish; most web animation cannot be reversed from its current speed, even in good products.
34. **Tooltip warmup** (Cost 2, Miss 4; Intent): waiting again for every neighbouring tooltip is small friction; many tooltip libraries leave grouping out or off.
35. **Delayed list removal** (Cost 2, Miss 4; Feedback): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
36. **Middle truncation** (Cost 2, Miss 4; Polish): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it yet; the working group agreed in August 2026 to add one ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
37. **Flick to dismiss** (Cost 2, Miss 4; Intent): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
38. **Steady accordions** (Cost 2, Miss 4; Layout): when a long section above closes, the header just clicked stays under the pointer. Chrome 159, Firefox 150 and WebKit 27.2 do not hold it for `<details name>`: the header moved by the whole height of the closed answer (measured 2026-12-23).
39. **Tactile controls** (Cost 2, Miss 4; Motion; owner): a control that gives nothing back on hover or press feels dead, and people wonder if it heard them. Lean, press, spring and pop, as lively as the app calls for, and quicker each time when repeated.
40. **No hard cuts** (Cost 2, Miss 4; Motion; owner): a picture that opens into its page by cutting to it makes people find their place again. The same thing moves and grows into its new place, and goes back the same way; only different content may cut.
41. **Sliding rows** (Cost 2, Miss 4; Motion; owner): rows that jump to a new order cannot be followed. They slide, so the eye keeps hold of the one it was on.
42. **Quiet the rest** (Cost 2, Miss 4; Feedback; owner): one line in a chart of six cannot be followed through the tangle. Point at one and the others fade back, in their places.
43. **Drag dead zone** (Cost 3, Miss 2; Intent): a click that turns into a small drag can move something by accident; most drag libraries have a threshold, though some need it switched on.
44. **Optimistic updates** (Cost 2, Miss 3; Feedback): waiting on the server for a like or a tick feels slow; most good products already update at once.
45. **Contained scroll** (Cost 2, Miss 3; Intent): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
46. **Prefetch on intent** (Cost 2, Miss 3; Speed): a link starts loading while the pointer rests on it, so the page opens at once.
47. **Steady digits** (Cost 2, Miss 3; Polish): changing numbers use equal-width digits, so a timer or a price does not jitter.
48. **Early uploads** (Cost 2, Miss 3; Speed): a file starts uploading when it is picked. [Uppy](https://uppy.io/docs/uppy/) waits by default
49. **Concentric corners** (Cost 1, Miss 4; Polish): a rounded box inside a rounded box has a smaller radius, so the gap stays even.
50. **Stretchy edges** (Cost 1, Miss 4; Motion; owner): a drag past the last photo that stops dead reads as stuck. It follows with growing resistance and springs back: that is the end, and it heard you.
51. **Anchored motion** (Cost 1, Miss 3; Feedback): a menu that appears from nowhere is barely noticed; many menus simply fade in.

## Candidates

One queue, in the order to build. Every entry passed tests 1 to 4 with Opus 5.5, Gemini 4 Neon and Astra 6.3 (2026-12-20), each voting on its own and then answering the others' reasons where they split, or is the owner's call ("owner"). Tests 5 and 6 are the owner's, applied to the whole queue on 2026-12-22. Scores are Cost·Miss, the middle of the three models' scores. Reach is how many apps have that kind of screen, 2 (several kinds of app) or 3 (most), and breaks ties. One kind of app fails test 6.


In reserve: **It follows your hand** (the result changes while the slider moves; most sliders already do). The owner dropped **Zoom where you point** (only maps need it) and **Labels hug their field** (obvious).

## Trimmed

The owner took these out to make room in a deck of 52 cards, SKILL.md included. Do not propose them again. Those listed in `src/docs/rules.ts` keep their rule in the skill. The last nine went by tests 1, 6 and 7 (owner, 2026-12-24): One-time codes repairs a poor design, Follow new messages and Edge scrolling fit one kind of screen, Calm frequent actions does not come across, and the rest need a keyboard to show. Four more went on 2026-12-25 (owner): Scroll edge shadows, where both rows scroll alike and nothing goes wrong, Fast starts, whose difference is over in 300 ms, and Steady caret and Paste to attach, which each fit one kind of field. Snap into line and Recent first went the same day (owner), when the deck was brought to 52.

- **Unobscured focus** (Cost 4, Miss 4; Layout): a link that takes focus behind a sticky header or cookie bar stays hidden, so keyboard users lose their place; most sticky bars leave `scroll-padding` unset. [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
- **IME-safe Enter** (Cost 4, Miss 4; Intent): for people writing Japanese, Chinese or Korean, the Enter that confirms a word sends half a message; many chat boxes ignore `isComposing`. Reports against [Kagi](https://kagifeedback.org/d/3406) and [Cursor](https://forum.cursor.com/t/japanese-ime-input-causes-unintended-chat-submission-when-pressing-enter-key-in-browser-version-agent/132905)
- **Timeout warnings** (Cost 4, Miss 4; Feedback): a session that ends without warning loses what was typed; many signed-in services give no countdown. WCAG 2.2.1; the [DWP](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) and [MOJ](https://design-patterns.service.justice.gov.uk/components/timeout-warning) design systems each had to build one
- **Focus return** (Cost 4, Miss 3; Intent): keyboard and screen reader users are thrown to the top of the page after every dialog; dialog libraries handle it, but hand-built dialogs often do not.
- **One name field** (Cost 4, Miss 3; Intent): a required first and last name refuses a name of one word and reverses one written family name first; 89% of checkouts split it ([Baymard](https://baymard.com/research-articles/checkout-flow-average-form-fields), [W3C](https://www.w3.org/International/questions/qa-personal-names))
- **Editable suggestions** (Cost 3, Miss 4; Intent): refining a search from a suggestion means typing it out again when arrowing leaves the field alone; missing on 58% of tested shops ([Baymard](https://baymard.com/research-articles/copy-search-suggestion-to-search-field))
- **Scroll-safe numbers** (Cost 3, Miss 4; Intent): scrolling past a focused number field changes its value unnoticed; most `type="number"` fields still do it. [GOV.UK](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/), [Carbon #11982](https://github.com/carbon-design-system/carbon/issues/11982)
- **Literal usernames** (Cost 3, Miss 4; Intent): a phone keyboard that capitalises or corrects a username sends a name that has no account; many sign-in fields leave autocapitalise and autocorrect on. Fixed late in WordPress, reported against Auth0
- **Accent-free search** (Cost 3, Miss 4; Intent): typing "cafe" finds nothing when the list says "Café", so people without the accent on their keyboard give up; most hand-built filters compare lower-cased text with `includes()`. [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
- **Quiet double-clicks** (Cost 2, Miss 3; Polish): quick presses on a + that has reached its limit, or on a checkbox label, select no text. A plain button never did; one switched off with `pointer-events: none` does (measured). [MDN user-select](https://developer.mozilla.org/en-US/docs/Web/CSS/user-select)
- **Whole characters** (Cost 2, Miss 4; Polish): a counter counts 👩‍💻 as one. [Unicode UAX 29](https://www.unicode.org/reports/tr29/)
- **Message direction** (Cost 3, Miss 4; Layout): Arabic and Hebrew messages on a left-to-right page show their punctuation and numbers at the wrong end; most chat lists leave `dir` unset. [W3C](https://www.w3.org/International/questions/qa-html-dir.en.html)
- **No focus zoom** (Cost 2, Miss 3; Touch): iOS does not zoom the page when a field is focused.
- **No sticky hover** (Cost 2, Miss 3; Touch): a tapped button does not stay lit on a phone. Tailwind changed its default in v4 ([Tailwind](https://tailwindcss.com/docs/upgrade-guide), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover))
- **Matching keyboards** (Cost 3, Miss 3; Touch): a number field that opens the letter keyboard costs a switch and narrow keys every time; 61% of mobile sites get at least one field wrong ([Baymard](https://baymard.com/blog/ux-statistics))
- **Two-step Backspace** (Cost 3, Miss 4; Intent): one Backspace too many in a recipient field removes a recipient unseen; [React-Select](https://react-select.com/props) and MUI remove it at once by default.
- **Matched fallback fonts** (Cost 2, Miss 4; Speed): the stand-in font is sized like the web font, so text does not jump when it arrives. [Chrome](https://developer.chrome.com/blog/font-fallbacks)
- **Skip link** (Cost 3, Miss 4; Input; owner): keyboard users tab through the whole header and menu on every page before reaching the content; many sites have no "Skip to content". WCAG 2.4.1
- **Roving focus** (Cost 2, Miss 4; Missing feature): a toolbar is one Tab stop, with the arrow keys inside it.
- **Steady scrollbar** (Cost 2, Miss 3; Layout): opening a dialog does not shift the page sideways.
- **Steady viewport height** (Cost 3, Miss 3; Layout): a full-height screen uses `svh` or `dvh`, so its bottom button is not under the phone browser's toolbar. [web.dev](https://web.dev/blog/viewport-units)
- **Wrap long strings** (Cost 3, Miss 3; Layout): a pasted link runs out of its bubble and under the button beside it; most layouts are tested only with short text. [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap)
- **Latest results** (Cost 2, Miss 3; Intent): stale results show only on a slow connection, but then they mislead; many hand-built search boxes do not cancel old requests.
- **No click-through** (Cost 2, Miss 3; Intent): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
- **Clean pasted text** (Cost 3, Miss 3; Missing feature): text pasted from a web page keeps bold and links but drops its fonts and highlights. [ProseMirror](https://prosemirror.net/docs/ref/)
- **Sign-in return** (Cost 3, Miss 3; Intent): signing in to save something ends on the home page with nothing saved; 34% of sites did not return people to their path in 2019 ([Baymard](https://baymard.com/research-articles/account-sign-in-flows))
- **Edit in place** (Cost 3, Miss 3; Intent): fixing one answer on a review screen sends people back through every step; 68% of order reviews do ([Baymard](https://baymard.com/checkout-usability/benchmark/step-type/order-review))
- **Passive map scroll** (Cost 3, Miss 3; Intent): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
- **Slider precision** (Cost 3, Miss 4; Intent): a linear price slider squeezes the prices most people want into a few pixels; 83% of top shops with a slider use a linear scale ([Baymard](https://baymard.com/blog/slider-interfaces))
- **Type to select** (Cost 3, Miss 3; Intent): a custom select that ignores typing makes people arrow through a long list; many hand-built listboxes leave typeahead out. [APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
- **Selectable cards** (Cost 2, Miss 4; Intent): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
- **Axis locking** (Cost 3, Miss 3; Intent): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
- **Still carousels** (Cost 3, Miss 3; Intent): text that slides away before it is read is a regular annoyance and a barrier for slow readers; many hero carousels still run on a timer.
- **One-time codes** (Cost 3, Miss 3; Intent): a code that will not paste or autofill means retyping it, sometimes after it expires; many six-box fields are six separate inputs.
- **Typing-safe shortcuts** (Cost 3, Miss 2; Intent): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
- **Layered Escape** (Cost 3, Miss 3; Intent): one Escape closes a menu and the dialog under it, and the half-filled form goes too; hand-built layers each listen for the key on their own. Reported against [Headless UI](https://github.com/tailwindlabs/headlessui/issues/779) in 2021 and fixed, and open against [Semantic UI React](https://github.com/Semantic-Org/Semantic-UI-React/issues/3194) since 2018
- **Resting pointer** (Cost 2, Miss 4; Intent): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
- **Keyboard reordering** (Cost 4, Miss 4; Input): a list that moves only by dragging shuts out keyboard and switch users; most hand-built drag lists have no other way. [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- **Follow new messages** (Cost 3, Miss 3; Intent): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
- **Edge scrolling** (Cost 3, Miss 3; Intent): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
- **Shift-click ranges** (Cost 2, Miss 4; Missing feature): Shift-click selects every row since the last click.
- **Calm frequent actions** (Cost 2, Miss 3; Motion): a menu opened hundreds of times a day appears without animation. Contested. [Emil Kowalski](https://emilkowal.ski/ui/you-dont-need-animations)
- **Steady caret** (Cost 3, Miss 4; Intent): a caret that jumps to the end after each reformat sends the next digits to the wrong place; most masking libraries have had the bug. [ngx-mask](https://www.github.com/JsDaddy/ngx-mask/issues/1344), [imask](https://www.github.com/uNmAnNeR/imaskjs/issues/916)
- **Paste to attach** (Cost 3, Miss 3; Missing feature): a pasted screenshot attaches to the message. [MDN paste](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event)
- **Scroll edge shadows** (Cost 3, Miss 4; Layout): a row with its scrollbar hidden, cut at an item's edge, looks complete, so what lies past it goes unseen; even strong cues are often missed ([NN/g](https://www.nngroup.com/articles/horizontal-scrolling/))
- **Fast starts** (Cost 2, Miss 3; Motion; owner): of two panels that take the same time, the one that sets off at full speed and then slows feels quicker than the one that creeps away.
- **Recent first** (Cost 3, Miss 3; Intent; owner): the same few choices are hunted for in a long list every time. The ones used last stand on top, and the whole list follows.
- **Snap into line** (Cost 2, Miss 3; Intent; owner): an event dragged by hand lands on 10:07, or over the end of the one before it. Near a sensible place, it goes there.

## Left out

These did not pass. "Owner" marks the owner's call; the rest failed test 5 or 6, or at least one of the three models under tests 1 to 4, and the reason says which. They show where the line is: match new candidates against them.
- **Focus rings** (owner): the browser draws them for free.
- **Linked labels** (owner): a `<label>` does it for free.
- **Real links** (owner): the obvious element, and the difference is in the browser's own menus.
- **Resumable uploads** (owner): the server has to change, which is beyond one screen and one prompt.
- **Edge-aware popovers** (owner): menu libraries flip at the edge for free.
- **Haptics and sound** (owner): niche, and a builder who needs it will ask.
- **Reduced motion** (owner): Without and With look the same unless the system setting is on.
- **Manual entry** (owner): obvious, and little to see.
- **Type the date** (owner): obvious, and little to see.
- **Password paste** (owner): obvious, and browsers allow paste unless a site blocks it.
- **Zoom-safe layout** (owner): like Reduced motion, it looks the same until the text size changes.
- **Short-screen headers** (owner): the same as Zoom-safe layout.
- **Focus after delete** (Cost 4): all three: Focus return already moves focus to the next file after a delete.
- **Keep the query** (Cost 3): all three: a first attempt keeps the query in the field.
- **Hidden means unfocusable** (Cost 4): Astra: removing the menu or `hidden` already does it. Opus and Gemini would pass it for menus that animate closed.
- **Patient toasts** (Cost 3): Opus: Undo over confirm already pauses its toast on hover and focus. Gemini and Astra would pass a card on errors that wait to be closed.
- **Reachable dialog buttons** (Cost 4): Astra: native dialogs already scroll. Opus and Gemini would pass it for hand-built modals.
- **Equal cookie choices** (Cost 3): all three: a hidden Reject is a business choice, not a slip.
- **Searchable accordions** (Cost 3): Opus and Gemini: it shows only through the browser's own Find bar.
- **Headphone pause** (Cost 3): Opus and Gemini: the platform already pauses, and a card cannot pull the plug.
- **Touch magnifier** (Cost 2): Opus and Gemini: phones give text a magnifier for free, and the rest is niche.
- **Main image first** (Cost 2): Opus: 83–84% of pages already load it first, and a plain image loads at once.
- **Combined filters** (Cost 3): all three: checkbox filters combine by default.
- **Keep valid answers** (Cost 3): all three: forms keep valid answers unless code clears them.
- **Pointer capture** (Cost 3): all three: native and library sliders already capture the pointer.
- **Positive checkboxes** (Cost 3): all three: a first attempt writes "Send me emails"; a negative label is on purpose.
- **Scrim over photos** (Cost 3): all three: builders shade a photo under text without being told.
- **Keep early typing** (Cost 4): all three: plain forms keep early typing; the reports were framework bugs, since fixed.
- **Safe-area insets** (Cost 2): all three: browsers keep content clear of the home indicator unless a page opts out.
- **Real buttons** (Cost 4): all three: builders reach for `<button>` first.
- **Conflicting edits** (Cost 3): all three: it needs a second person and a check behind the screen.
- **Release to act** (Cost 3): all three: native buttons already act on release.
- **Unit prices** (owner): content: it is what a shop shows, and only shops need it.
- **Arrival dates** (owner): content: it is what a shop shows, and only shops need it.
- **Weighted ratings** (owner): one kind of app: a formula for ranking products.
- **Specific errors** (owner): content: it is writing advice.
- **Unambiguous dates** (owner): content: it is writing advice.
- **Specific button words** (owner): content: it is writing advice.
- **Reveal password** (owner): it adds a control of its own.
- **Keep the extension** (owner): one kind of app: only file managers rename files.
- **Remembered volume** (owner): one kind of app: only media players need it.
- **Right-aligned numbers** (owner): obvious, a table convention builders already know, and little to see.
- **Growing text areas** (owner): obvious, since every chat box does it.
- **Lasting labels** (owner): obvious, standard form advice.
- **Frozen first column** (owner): obvious, known from every spreadsheet.
- **Enter key hints** (owner): little to see, only the word on one key of a phone keyboard.
- **Balanced headings** (owner): little to see, only where a heading breaks.
- **Context replay**: one kind of app: only podcast and audiobook players need it.
- **Visible sizes**: one kind of app: only shops sell by size.
- **Labelled icons**: content: it adds words to the toolbar.
- **Named time zones**: content: it changes what the time says.
- **Helpful no results**: content: it changes what the empty page says.
- **Ellipsis means more**: content: it changes what the button says.
- **Curly quotes**: content: it changes the characters in the text.
- **Applied filters**: it adds controls of its own, a row of removable filters.

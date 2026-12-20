# Card scores

## The tests

A detail gets a card only if it passes all four tests, the same ones as `/docs#choosing`:
1. **You can see it.** Without and With look or feel different on screen. A stand-in is fine: a drawn hand for reach, a shown keyboard, a sound. A difference only in the code or a screen reader fails.
2. **It is not obvious.** Someone building the screen would not think of it unprompted. "Let people type the date" fails.
3. **Good products miss it.** Neglect 1 fails.
4. **It fits in a card.** One screen and one person, with no server and no long setup.

Any kind passes: intent, feedback, layout, polish, words, speed, touch, sound, a missing feature. Contested details pass, with the disagreement in the notes. Intent, Feedback and Layout are the kinds in the deck so far:
- **Intent**: the same input could mean two things, and the app acts on the one the person meant. Safe triangle is the model: a pointer crossing another item could mean "open that" or "I am passing through to the submenu".
- **Feedback**: the app shows what it is doing, honestly and at the moment it helps.
- **Layout**: controls sit where hands and eyes can reach them, and stay there. Thumb reach is the model: a main action the thumb holding the phone cannot reach costs a shift of grip on every press.

The floor (`ACCESS` in `src/docs/site.ts`) is checked on every card, and a floor item can still get a card of its own when it passes.

The owner's calls on borderline examples (2026-12-14) are marked in "Added by the four tests" and "Left out" below. Match new candidates against them.

## The axes

Every detail that passes is scored 1 to 4 on two axes. Lists run from the top-right corner (Cost 4, Neglect 4) outwards, by distance from it, with ties going to the higher Cost.

**Cost**: how much worse the experience is without the detail, meaning how often people hit the problem times how bad it is when they do.
1. Barely noticed.
2. Small friction, now and then.
3. Regular friction, or an occasional real loss.
4. Blocks people, loses their work or trust, or shuts some people out.

Losing work scores 4 when an ordinary action loses it (a reload, Back, a timeout) and 3 when it takes a slip (a stray click, a rare clash).

**Neglect**: of good, well-known products, how many ship without it.
1. Nearly all get it right, often for free from the platform.
2. Most get it right.
3. Many miss it.
4. Most miss it, good teams included.

## In the deck

1. **Generous hit targets** (Cost 4, Neglect 3; Intent): small icons with tiny hit areas get mis-tapped on phones and shut out people with shaky hands; many icon bars still size the target to the glyph.
2. **Forgiving inputs** (Cost 4, Neglect 3; Intent): a phone or card number rejected for its spaces stops people at the last step of a form; many forms still reject them.
3. **Focus return** (Cost 4, Neglect 3; Intent): keyboard and screen reader users are thrown to the top of the page after every dialog; dialog libraries handle it, but hand-built dialogs often do not.
4. **Kept drafts** (Cost 4, Neglect 3; Intent): text lost to a reload, Back or a switch of thread has to be written again; many message boxes keep nothing. [GitHub session-resume](https://github.com/github/session-resume)
5. **IME-safe Enter** (Cost 4, Neglect 3; Intent): for people writing Japanese, Chinese or Korean, the Enter that confirms a word sends half a message; many chat boxes ignore `isComposing`. Reports against [Kagi](https://kagifeedback.org/d/3406) and [Cursor](https://forum.cursor.com/t/japanese-ime-input-causes-unintended-chat-submission-when-pressing-enter-key-in-browser-version-agent/132905)
6. **Timeout warnings** (Cost 4, Neglect 3; Feedback): a session that ends without warning loses what was typed; many signed-in services give no countdown. WCAG 2.2.1; the [DWP](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) and [MOJ](https://design-patterns.service.justice.gov.uk/components/timeout-warning) design systems each had to build one
7. **Hoverable popovers** (Cost 4, Neglect 3; Intent): a hover card that closes on the way to its own button cannot be used at all; many hover cards close when the pointer leaves the trigger. [WCAG 1.4.13](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
8. **Steady caret** (Cost 3, Neglect 4; Intent): a caret that jumps to the end after each reformat sends the next digits to the wrong place; most masking libraries have had the bug. [ngx-mask](https://www.github.com/JsDaddy/ngx-mask/issues/1344), [imask](https://www.github.com/uNmAnNeR/imaskjs/issues/916)
9. **Editable suggestions** (Cost 3, Neglect 4; Intent): refining a search from a suggestion means typing it out again when arrowing leaves the field alone; missing on 58% of tested shops ([Baymard](https://baymard.com/research-articles/copy-search-suggestion-to-search-field))
10. **Edit in place** (Cost 3, Neglect 4; Intent): fixing one answer on a review screen sends people back through every step; 68% of order reviews do ([Baymard](https://baymard.com/checkout-usability/benchmark/step-type/order-review))
11. **Safe triangle** (Cost 3, Neglect 3; Intent): a submenu that closes on a diagonal move is hit on every trip through a nested menu; operating systems do this, many web menus do not.
12. **Undo over confirm** (Cost 3, Neglect 3; Intent): people click through confirmations without reading and still lose things; many products still put a dialog before every delete.
13. **Patient validation** (Cost 3, Neglect 3; Intent): errors shouting at people while they type are met in almost every form; many forms validate on every key press.
14. **Scroll memory** (Cost 3, Neglect 3; Intent): losing your place in a long list is a regular frustration; many single-page apps reset the scroll on Back.
15. **One-time codes** (Cost 3, Neglect 3; Intent): a code that will not paste or autofill means retyping it, sometimes after it expires; many six-box fields are six separate inputs.
16. **Enabled submit** (Cost 3, Neglect 3; Feedback): a greyed-out button that does not say why can leave people stuck; the pattern is common.
17. **Still carousels** (Cost 3, Neglect 3; Intent): text that slides away before it is read is a regular annoyance and a barrier for slow readers; many hero carousels still run on a timer.
18. **Soft limits** (Cost 3, Neglect 3; Feedback): a field that cuts a paste at its limit loses the end without a word; many forms use a bare `maxlength`. [GOV.UK character count](https://design-system.service.gov.uk/components/character-count/)
19. **Scroll-safe numbers** (Cost 3, Neglect 3; Intent): scrolling past a focused number field changes its value unnoticed; most `type="number"` fields still do it. [GOV.UK](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/), [Carbon #11982](https://github.com/carbon-design-system/carbon/issues/11982)
20. **Type to select** (Cost 3, Neglect 3; Intent): a custom select that ignores typing makes people arrow through a long list; many hand-built listboxes leave typeahead out. [APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
21. **Thumb reach** (Cost 3, Neglect 3; Layout): a main action at the top of a phone screen means shifting the grip for every press; many apps still put it in the top bar. In 1,333 observations of people using a phone, 49% held it in one hand, and a third of those used the left thumb ([Steven Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php))
22. **Busy buttons** (Cost 4, Neglect 2; Intent): a second press can pay twice or post twice; most good products already guard against it.
23. **Interruptible motion** (Cost 2, Neglect 4; Intent): a panel that finishes its run before reversing feels sluggish; most web animation cannot be reversed from its current speed, even in good products.
24. **Delayed spinners** (Cost 2, Neglect 4; Feedback): a spinner flashing for a moment makes a fast action feel slow; most spinners appear at once.
25. **Drag dead zone** (Cost 3, Neglect 2; Intent): a click that turns into a small drag can move something by accident; most drag libraries have a threshold, though some need it switched on.
26. **Skeleton screens** (Cost 3, Neglect 2; Feedback): content that jumps as it loads leads to misclicks; most good products now hold the layout.
27. **Latest results** (Cost 2, Neglect 3; Intent): stale results show only on a slow connection, but then they mislead; many hand-built search boxes do not cancel old requests.
28. **Tooltip warmup** (Cost 2, Neglect 3; Intent): waiting again for every neighbouring tooltip is small friction; many tooltip libraries leave grouping out or off.
29. **Optimistic updates** (Cost 2, Neglect 2; Feedback): waiting on the server for a like or a tick feels slow; most good products already update at once.
30. **Anchored motion** (Cost 1, Neglect 3; Feedback): a menu that appears from nowhere is barely noticed; many menus simply fade in.

## Candidates

Opus 5.5, Gemini 4 Neon and Astra 6.2 each proposed 30 details on their own. Merged, that came to 62, and 39 passed the first test, intent or feedback. 10 of them are now in the deck, and Release to act fails the four tests. The scores are the final ones, set against the same anchors as the deck. After the family come the models that proposed the detail, with their scores as Cost·Neglect. Within a score, details more models proposed come first. "Fit" flags a detail that would make an awkward card.

1. **Focus after delete** (Cost 4, Neglect 4; Intent; Opus 4·4): when a row is deleted, focus moves to the next row, or the previous one if it was last, instead of falling to the page. No library does it for you. [Adrian Roselli](https://adrianroselli.com/2023/08/where-to-put-focus-when-deleting-a-thing.html), [Lightning Design System](https://lightningdesignsystem.com/accessibility/guidelines/global-focus). Fit: Focus return already shows it, after Delete in its dialog.
2. **Patient toasts** (Cost 3, Neglect 3; Feedback; Opus 3·3, Gemini 4·3, Astra 2·3): a toast's timer pauses while it is hovered or focused, and errors wait to be closed. [MUI Snackbar](https://mui.com/material-ui/react-snackbar/) does neither by default. Fit: Undo over confirm already shows the pause.
3. **Drag-safe backdrops** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 4·3): selecting text in a dialog and releasing outside it does not close the dialog. Fixed in [PrimeVue](https://www.github.com/primefaces/primevue/pull/5160) and [Bluesky](https://github.com/bluesky-social/social-app/pull/6097), still reported elsewhere
4. **Follow new messages** (Cost 3, Neglect 3; Intent; Gemini 3·3, Astra 3·3): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
5. **Dirty dialog guard** (Cost 3, Neglect 3; Intent; Gemini 4·4): an untouched dialog closes on Escape or outside click, and an edited one asks first. Radix, Headless UI and MUI close regardless by default.
6. **Keep valid answers** (Cost 3, Neglect 3; Intent; Astra 3·3): a failed submit keeps every answer that was fine. 34% of checkouts clear the card number ([Baymard](https://baymard.com/research-articles/preserve-card-details-on-error))
7. **Back closes previews** (Cost 3, Neglect 3; Intent; Astra 3·3): Back closes a full-screen photo instead of leaving the album. 37% of shops in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
8. **Keep the query** (Cost 3, Neglect 3; Intent; Astra 3·3): the search box above the results still holds what you searched. Cleared on 33% of desktop and 42% of mobile sites in 2021 ([Baymard](https://baymard.com/research-articles/persist-search-queries))
9. **Literal usernames** (Cost 3, Neglect 3; Intent; Opus 3·3): username, email and code fields turn off autocapitalise and autocorrect, so what you typed is what is sent. Fixed late in WordPress, reported against Auth0
10. **Axis locking** (Cost 3, Neglect 3; Intent; Gemini 3·4): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
11. **Delayed list removal** (Cost 3, Neglect 3; Feedback; Gemini 3·4): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
12. **Two-step Backspace** (Cost 3, Neglect 3; Intent; Gemini 3·4): the first Backspace in an empty recipient field highlights the last chip, and the second removes it. [React-Select](https://react-select.com/props) and MUI remove it at once by default
13. **Passive map scroll** (Cost 3, Neglect 3; Intent; Gemini 3·3): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
14. **Conflicting edits** (Cost 3, Neglect 3; Feedback; Astra 4·3): when two people save the same field, the second sees both versions instead of a "Saved" that hides the overwrite. [MediaWiki](https://www.mediawiki.org/wiki/Help:Edit_conflict). Fit: needs two people in the demo.
15. **Reveal password** (Cost 2, Neglect 4; Feedback; Astra 2·4): a Show button reveals the typed password for a correction. 41 of 66 sampled login forms had none ([study](https://faculty.cc.gatech.edu/~frankli/papers/PasswordMasking_CCS24.pdf))
16. **Middle truncation** (Cost 2, Neglect 4; Feedback; Gemini 3·4): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
17. **Resting pointer** (Cost 2, Neglect 4; Intent; Opus 2·4): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
18. **Selectable cards** (Cost 2, Neglect 4; Intent; Opus 2·4): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
19. **Layered Escape** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 4·3, Astra 3·2): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
20. **Pointer capture** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 3·3): a grabbed slider keeps following the pointer off its track until release. [MDN setPointerCapture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)
21. **Typing-safe shortcuts** (Cost 3, Neglect 2; Intent; Opus 3·2, Astra 3·2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
22. **Edge scrolling** (Cost 3, Neglect 2; Intent; Astra 3·2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
23. **Contained scroll** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 3·3, Astra 2·3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
24. **Flick to dismiss** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 2·4): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
25. **Keep the extension** (Cost 2, Neglect 3; Intent; Astra 2·3): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
26. **No click-through** (Cost 2, Neglect 3; Intent; Opus 2·3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
27. **Steady accordions** (Cost 2, Neglect 3; Intent; Opus 2·4): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
28. **Enter key hints** (Cost 1, Neglect 4; Feedback; Opus 1·4): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
## Added by the four tests

The intent-or-feedback test left these out. They pass the four tests, so they are candidates now. "Owner" marks the owner's own call; the rest were sorted by the tests.

**Scored**, with the first round's Cost·Neglect. Kind and sources still to be filled in.
- **Keyboard reordering** (4·4; owner): anything draggable can also be moved with the keyboard or a Move button.
- **Focus rings** (4·3; owner): keyboard focus always shows a clear ring.
- **Linked labels** (4·3; owner): clicking a checkbox's text ticks it.
- **Unobscured focus** (4·3): a control focused behind a sticky header scrolls into view.
- **Actions without hover** (4·3): hover-only row actions also appear on focus and on touch screens.
- **Hidden means unfocusable** (4·3): a closed menu's links leave the Tab order.
- **Skip link** (3·4; owner): the first Tab offers "Skip to content".
- **Real links** (3·3; owner): anything that goes to a page is a link, so Cmd-click and Copy link work.
- **Resumable uploads** (3·3; owner): a broken upload carries on from where it stopped.
- **Keyboard-aware sheets** (3·3; owner): a bottom sheet rises with the phone keyboard.
- **Slider precision** (3·3): a slider gives room where values cluster.
- **Real buttons** (4·2): anything clickable that is not a link is a button, so Tab and Enter reach it.
- **Edge-aware popovers** (3·2; owner): a menu near the screen's edge flips to stay visible.
- **Combined filters** (3·2): two values in one filter can be on together.
- **Shift-click ranges** (2·3; owner): Shift-click selects every row since the last click.
- **Steady scrollbar** (2·3; owner): opening a dialog does not shift the page sideways.
- **No focus zoom** (2·3; owner): iOS does not zoom the page when a field is focused.
- **Roving focus** (2·3): a toolbar is one Tab stop, with the arrow keys inside it.
- **Growing text areas** (2·3): a text area grows with its text.

**Scored by Opus**, all the owner's. Kind and sources still to be filled in.
- **Specific button words** (3·3): a button says "Delete 3 files", not "OK".
- **Prefetch on intent** (2·3): a link starts loading while the pointer rests on it, so the page opens at once.
- **Steady digits** (2·3): changing numbers use equal-width digits, so a timer or a price does not jitter.
- **Balanced headings** (1·3): a two-line heading splits evenly instead of leaving one word on its own.
- **Concentric corners** (1·3): a rounded box inside a rounded box has a smaller radius, so the gap stays even.
- **Optical alignment** (1·3): an icon or a play triangle is nudged to look centred, not just measure centred.
- **Haptics and sound** (1·3): a small buzz or click confirms a toggle or a drop on a phone.

## Left out

These fail one of the four tests. Scores are kept for reference.
- **Reduced motion** (4·3; owner): Without and With look the same unless the system setting is on.
- **Manual entry** (4·3; owner): obvious, and little to see.
- **Type the date** (3·3; owner): obvious, and little to see.
- **Password paste** (4·2; owner): obvious, and browsers allow paste unless a site blocks it.
- **Release to act** (3·1): nearly every product gets it right, since native buttons do it ([WCAG G212](https://www.w3.org/WAI/WCAG22/Techniques/general/G212)).

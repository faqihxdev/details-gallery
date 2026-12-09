# Card scores

## The gate

A detail gets a card only if it closes a gap between what a person means and what the app does, in one of two ways:
- **Intent**: the same input could mean two things, and the app acts on the one the person meant. Safe triangle is the model: a pointer crossing another item could mean "open that" or "I am passing through to the submenu".
- **Feedback**: the app shows what it is doing, honestly and at the moment it helps.

Details that make an app usable by everyone, or make it work at all, fail the gate. Every card's demo and accessibility notes should already get them right.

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
9. **Safe triangle** (Cost 3, Neglect 3; Intent): a submenu that closes on a diagonal move is hit on every trip through a nested menu; operating systems do this, many web menus do not.
10. **Undo over confirm** (Cost 3, Neglect 3; Intent): people click through confirmations without reading and still lose things; many products still put a dialog before every delete.
11. **Patient validation** (Cost 3, Neglect 3; Intent): errors shouting at people while they type are met in almost every form; many forms validate on every key press.
12. **Scroll memory** (Cost 3, Neglect 3; Intent): losing your place in a long list is a regular frustration; many single-page apps reset the scroll on Back.
13. **One-time codes** (Cost 3, Neglect 3; Intent): a code that will not paste or autofill means retyping it, sometimes after it expires; many six-box fields are six separate inputs.
14. **Enabled submit** (Cost 3, Neglect 3; Feedback): a greyed-out button that does not say why can leave people stuck; the pattern is common.
15. **Still carousels** (Cost 3, Neglect 3; Intent): text that slides away before it is read is a regular annoyance and a barrier for slow readers; many hero carousels still run on a timer.
16. **Busy buttons** (Cost 4, Neglect 2; Intent): a second press can pay twice or post twice; most good products already guard against it.
17. **Interruptible motion** (Cost 2, Neglect 4; Intent): a panel that finishes its run before reversing feels sluggish; most web animation cannot be reversed from its current speed, even in good products.
18. **Delayed spinners** (Cost 2, Neglect 4; Feedback): a spinner flashing for a moment makes a fast action feel slow; most spinners appear at once.
19. **Drag dead zone** (Cost 3, Neglect 2; Intent): a click that turns into a small drag can move something by accident; most drag libraries have a threshold, though some need it switched on.
20. **Skeleton screens** (Cost 3, Neglect 2; Feedback): content that jumps as it loads leads to misclicks; most good products now hold the layout.
21. **Latest results** (Cost 2, Neglect 3; Intent): stale results show only on a slow connection, but then they mislead; many hand-built search boxes do not cancel old requests.
22. **Tooltip warmup** (Cost 2, Neglect 3; Intent): waiting again for every neighbouring tooltip is small friction; many tooltip libraries leave grouping out or off.
23. **Optimistic updates** (Cost 2, Neglect 2; Feedback): waiting on the server for a like or a tick feels slow; most good products already update at once.
24. **Anchored motion** (Cost 1, Neglect 3; Feedback): a menu that appears from nowhere is barely noticed; many menus simply fade in.

## Candidates

Opus 5.5, Gemini 4 Neon and Astra 6.2 each proposed 30 details on their own. Merged, that came to 62, and 39 pass the gate; 5 of them are now in the deck. The scores are the final ones, set against the same anchors as the deck. After the family come the models that proposed the detail, with their scores as Cost·Neglect. Within a score, details more models proposed come first. "Fit" flags a detail that would make an awkward card.

1. **Focus after delete** (Cost 4, Neglect 4; Intent; Opus 4·4): when a row is deleted, focus moves to the next row, or the previous one if it was last, instead of falling to the page. No library does it for you. [Adrian Roselli](https://adrianroselli.com/2023/08/where-to-put-focus-when-deleting-a-thing.html), [Lightning Design System](https://lightningdesignsystem.com/accessibility/guidelines/global-focus). Fit: Focus return already shows it, after Delete in its dialog.
2. **Editable suggestions** (Cost 3, Neglect 4; Intent; Astra 3·4): arrowing to a search suggestion puts it in the field, so you can keep typing. Missing on 58% of tested shops ([Baymard](https://baymard.com/research-articles/copy-search-suggestion-to-search-field))
3. **Edit in place** (Cost 3, Neglect 4; Intent; Astra 3·4): a review screen lets you fix one answer where it is, instead of sending you back through the steps. 68% send people back ([Baymard](https://baymard.com/checkout-usability/benchmark/step-type/order-review)). Fit: a step in a flow, bigger than most cards.
4. **Soft limits** (Cost 3, Neglect 3; Feedback; Opus 3·3, Gemini 3·4, Astra 3·3): a field over its limit keeps the whole paste, marks the excess and counts down, instead of cutting silently. [GOV.UK character count](https://design-system.service.gov.uk/components/character-count/)
5. **Scroll-safe numbers** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 4·4, Astra 3·3): scrolling the page over a number field never changes its value. [GOV.UK](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/), [Carbon #11982](https://github.com/carbon-design-system/carbon/issues/11982)
6. **Type to select** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 3·3, Astra 2·3): typing "por" in an open custom select jumps to Portugal, as a native one does. [APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
7. **Patient toasts** (Cost 3, Neglect 3; Feedback; Opus 3·3, Gemini 4·3, Astra 2·3): a toast's timer pauses while it is hovered or focused, and errors wait to be closed. [MUI Snackbar](https://mui.com/material-ui/react-snackbar/) does neither by default. Fit: Undo over confirm already shows the pause.
8. **Drag-safe backdrops** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 4·3): selecting text in a dialog and releasing outside it does not close the dialog. Fixed in [PrimeVue](https://www.github.com/primefaces/primevue/pull/5160) and [Bluesky](https://github.com/bluesky-social/social-app/pull/6097), still reported elsewhere
9. **Follow new messages** (Cost 3, Neglect 3; Intent; Gemini 3·3, Astra 3·3): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
10. **Dirty dialog guard** (Cost 3, Neglect 3; Intent; Gemini 4·4): an untouched dialog closes on Escape or outside click, and an edited one asks first. Radix, Headless UI and MUI close regardless by default.
11. **Keep valid answers** (Cost 3, Neglect 3; Intent; Astra 3·3): a failed submit keeps every answer that was fine. 34% of checkouts clear the card number ([Baymard](https://baymard.com/research-articles/preserve-card-details-on-error))
12. **Back closes previews** (Cost 3, Neglect 3; Intent; Astra 3·3): Back closes a full-screen photo instead of leaving the album. 37% of shops in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
13. **Keep the query** (Cost 3, Neglect 3; Intent; Astra 3·3): the search box above the results still holds what you searched. Cleared on 33% of desktop and 42% of mobile sites in 2021 ([Baymard](https://baymard.com/research-articles/persist-search-queries))
14. **Literal usernames** (Cost 3, Neglect 3; Intent; Opus 3·3): username, email and code fields turn off autocapitalise and autocorrect, so what you typed is what is sent. Fixed late in WordPress, reported against Auth0
15. **Axis locking** (Cost 3, Neglect 3; Intent; Gemini 3·4): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
16. **Delayed list removal** (Cost 3, Neglect 3; Feedback; Gemini 3·4): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
17. **Two-step Backspace** (Cost 3, Neglect 3; Intent; Gemini 3·4): the first Backspace in an empty recipient field highlights the last chip, and the second removes it. [React-Select](https://react-select.com/props) and MUI remove it at once by default
18. **Passive map scroll** (Cost 3, Neglect 3; Intent; Gemini 3·3): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
19. **Conflicting edits** (Cost 3, Neglect 3; Feedback; Astra 4·3): when two people save the same field, the second sees both versions instead of a "Saved" that hides the overwrite. [MediaWiki](https://www.mediawiki.org/wiki/Help:Edit_conflict). Fit: needs two people in the demo.
20. **Reveal password** (Cost 2, Neglect 4; Feedback; Astra 2·4): a Show button reveals the typed password for a correction. 41 of 66 sampled login forms had none ([study](https://faculty.cc.gatech.edu/~frankli/papers/PasswordMasking_CCS24.pdf))
21. **Middle truncation** (Cost 2, Neglect 4; Feedback; Gemini 3·4): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
22. **Resting pointer** (Cost 2, Neglect 4; Intent; Opus 2·4): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
23. **Selectable cards** (Cost 2, Neglect 4; Intent; Opus 2·4): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
24. **Layered Escape** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 4·3, Astra 3·2): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
25. **Pointer capture** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 3·3): a grabbed slider keeps following the pointer off its track until release. [MDN setPointerCapture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)
26. **Typing-safe shortcuts** (Cost 3, Neglect 2; Intent; Opus 3·2, Astra 3·2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
27. **Edge scrolling** (Cost 3, Neglect 2; Intent; Astra 3·2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
28. **Contained scroll** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 3·3, Astra 2·3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
29. **Flick to dismiss** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 2·4): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
30. **Keep the extension** (Cost 2, Neglect 3; Intent; Astra 2·3): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
31. **No click-through** (Cost 2, Neglect 3; Intent; Opus 2·3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
32. **Steady accordions** (Cost 2, Neglect 3; Intent; Opus 2·4): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
33. **Enter key hints** (Cost 1, Neglect 4; Feedback; Opus 1·4): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
34. **Release to act** (Cost 3, Neglect 1; Intent; Astra 3·1): a button acts on release, so sliding off it cancels. Native buttons do it ([WCAG G212](https://www.w3.org/WAI/WCAG22/Techniques/general/G212))

## Left out by the gate

These matter, but none of them is about reading intent or giving feedback. Scores are kept for reference.

**Access**: lets more people use the app at all.
- **Keyboard reordering** (4·4): anything draggable can also be moved with the keyboard or a Move button.
- **Unobscured focus** (4·3): a control focused behind a sticky header scrolls into view.
- **Actions without hover** (4·3): hover-only row actions also appear on focus and on touch screens.
- **Hidden means unfocusable** (4·3): a closed menu's links leave the Tab order.
- **Focus rings** (4·3): keyboard focus always shows a clear ring.
- **Reduced motion** (4·3): large motion becomes fades when the system asks for less.
- **Skip link** (3·4): the first Tab offers "Skip to content".
- **Password paste** (4·2): password fields never block paste.
- **Roving focus** (2·3): a toolbar is one Tab stop, with the arrow keys inside it.

**Right element**: using the element the platform already provides.
- **Linked labels** (4·3): clicking a checkbox's text ticks it.
- **Real links** (3·3): anything that goes to a page is a link.
- **Real buttons** (4·2): anything clickable that is not a link is a button.

**Capability**: a missing feature rather than a misread one.
- **Manual entry** (4·3): people can type an answer a lookup cannot find.
- **Type the date** (3·3): a date field takes a typed date.
- **Slider precision** (3·3): a slider gives room where values cluster.
- **Combined filters** (3·2): two values in one filter can be on together.
- **Shift-click ranges** (2·3): Shift-click selects every row since the last click.

**Robustness**: layout and engineering that keep the app working.
- **Resumable uploads** (3·3): a broken upload carries on from where it stopped.
- **Keyboard-aware sheets** (3·3): a bottom sheet rises with the phone keyboard.
- **Edge-aware popovers** (3·2): a menu near the screen's edge flips to stay visible.
- **Steady scrollbar** (2·3): opening a dialog does not shift the page sideways.
- **Growing text areas** (2·3): a text area grows with its text.
- **No focus zoom** (2·3): iOS does not zoom the page when a field is focused.

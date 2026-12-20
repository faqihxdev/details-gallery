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

On 2026-12-20 Opus 5.5, Gemini 4 Neon and Astra 6.3 each re-checked the rest against the four tests, and two of three decide. Conflicting edits fails and moved to "Left out". Patient toasts dropped to Neglect 2, since MUI Snackbar and Radix Toast already pause on hover and focus. Three verdicts were split, and pass for now: Keep valid answers (Gemini: obvious), Reveal password (Astra: obvious) and Pointer capture (Opus: native sliders and the main libraries do it).

1. **Focus after delete** (Cost 4, Neglect 4; Intent; Opus 4·4): when a row is deleted, focus moves to the next row, or the previous one if it was last, instead of falling to the page. No library does it for you. [Adrian Roselli](https://adrianroselli.com/2023/08/where-to-put-focus-when-deleting-a-thing.html), [Lightning Design System](https://lightningdesignsystem.com/accessibility/guidelines/global-focus). Fit: Focus return already shows it, after Delete in its dialog.
2. **Drag-safe backdrops** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 4·3): selecting text in a dialog and releasing outside it does not close the dialog. Fixed in [PrimeVue](https://www.github.com/primefaces/primevue/pull/5160) and [Bluesky](https://github.com/bluesky-social/social-app/pull/6097), still reported elsewhere
3. **Follow new messages** (Cost 3, Neglect 3; Intent; Gemini 3·3, Astra 3·3): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
4. **Dirty dialog guard** (Cost 3, Neglect 3; Intent; Gemini 4·4): an untouched dialog closes on Escape or outside click, and an edited one asks first. Radix, Headless UI and MUI close regardless by default.
5. **Keep valid answers** (Cost 3, Neglect 3; Intent; Astra 3·3): a failed submit keeps every answer that was fine. 34% of checkouts clear the card number ([Baymard](https://baymard.com/research-articles/preserve-card-details-on-error))
6. **Back closes previews** (Cost 3, Neglect 3; Intent; Astra 3·3): Back closes a full-screen photo instead of leaving the album. 37% of shops in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
7. **Keep the query** (Cost 3, Neglect 3; Intent; Astra 3·3): the search box above the results still holds what you searched. Cleared on 33% of desktop and 42% of mobile sites in 2021 ([Baymard](https://baymard.com/research-articles/persist-search-queries))
8. **Literal usernames** (Cost 3, Neglect 3; Intent; Opus 3·3): username, email and code fields turn off autocapitalise and autocorrect, so what you typed is what is sent. Fixed late in WordPress, reported against Auth0
9. **Axis locking** (Cost 3, Neglect 3; Intent; Gemini 3·4): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
10. **Delayed list removal** (Cost 3, Neglect 3; Feedback; Gemini 3·4): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
11. **Two-step Backspace** (Cost 3, Neglect 3; Intent; Gemini 3·4): the first Backspace in an empty recipient field highlights the last chip, and the second removes it. [React-Select](https://react-select.com/props) and MUI remove it at once by default
12. **Passive map scroll** (Cost 3, Neglect 3; Intent; Gemini 3·3): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
13. **Reveal password** (Cost 2, Neglect 4; Feedback; Astra 2·4): a Show button reveals the typed password for a correction. 41 of 66 sampled login forms had none ([study](https://faculty.cc.gatech.edu/~frankli/papers/PasswordMasking_CCS24.pdf))
14. **Middle truncation** (Cost 2, Neglect 4; Feedback; Gemini 3·4): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
15. **Resting pointer** (Cost 2, Neglect 4; Intent; Opus 2·4): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
16. **Selectable cards** (Cost 2, Neglect 4; Intent; Opus 2·4): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
17. **Patient toasts** (Cost 3, Neglect 2; Feedback; Opus 3·3, Gemini 4·3, Astra 2·3): a toast's timer pauses while it is hovered or focused, and errors wait to be closed. [MUI Snackbar](https://mui.com/material-ui/react-snackbar/) and [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast) already pause on hover and focus, so the card would rest on errors that wait to be closed. Fit: Undo over confirm already shows the pause.
18. **Layered Escape** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 4·3, Astra 3·2): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
19. **Pointer capture** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 3·3): a grabbed slider keeps following the pointer off its track until release. [MDN setPointerCapture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)
20. **Typing-safe shortcuts** (Cost 3, Neglect 2; Intent; Opus 3·2, Astra 3·2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
21. **Edge scrolling** (Cost 3, Neglect 2; Intent; Astra 3·2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
22. **Contained scroll** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 3·3, Astra 2·3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
23. **Flick to dismiss** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 2·4): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
24. **Keep the extension** (Cost 2, Neglect 3; Intent; Astra 2·3): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
25. **No click-through** (Cost 2, Neglect 3; Intent; Opus 2·3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
26. **Steady accordions** (Cost 2, Neglect 3; Intent; Opus 2·4): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
27. **Enter key hints** (Cost 1, Neglect 4; Feedback; Opus 1·4): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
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

## Found under the four tests

On 2026-12-20 Opus 5.5, Gemini 4 Neon and Astra 6.3 each proposed up to 20 details on their own, mostly of the kinds the first search left out. Merged, that came to 51. The first score is the merged one. After the kind come the models that proposed the detail, with their scores. Within a score, details more models proposed come first. "Check" marks a detail that may clash with one of the owner's calls. Neglect without a study behind it is judgement.

1. **One name field** (4·4; Words; Astra 4·4): one field takes a whole name, including a name of one word. 89% of checkouts split it ([Baymard](https://baymard.com/research-articles/checkout-flow-average-form-fields), [GOV.UK names](https://design-system.service.gov.uk/patterns/names/))
2. **Not colour alone** (4·3; Polish; Gemini 4·3, Astra 4·3): status dots carry a shape, and chart lines carry their own names, so nothing depends on telling red from green. [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html), [ONS chart elements](https://service-manual.ons.gov.uk/data-visualisation/build-specifications/chart-elements)
3. **Reachable dialog buttons** (4·3; Layout; Opus 4·3): a dialog taller than the screen scrolls, so Save can still be reached on a short phone. [Strapi #1328](https://www.github.com/strapi/design-system/issues/1328)
4. **Zoom-safe layout** (4·3; Layout; Gemini 4·3): text at 200% grows its tabs and pills instead of clipping. [WCAG 1.4.4](https://www.w3.org/WAI/WCAG21/Understanding/resize-text.html). Check: like Reduced motion, it looks the same until a setting changes, unless the card has its own text-size slider.
5. **Short-screen headers** (4·3; Layout; Astra 4·3): sticky bars let go when too little reading room is left. [W3C C34](https://www.w3.org/WAI/WCAG22/Techniques/css/C34). Check: the same as Zoom-safe layout.
6. **Specific errors** (3·4; Words; Opus 3·3, Astra 3·4): an error names the fault and the fix, such as "Enter a date in the past", not "Invalid input". 98% of sites lack them ([Baymard](https://baymard.com/research-articles/adaptive-validation-error-messages), [GOV.UK error message](https://design-system.service.gov.uk/components/error-message/))
7. **Matching keyboards** (3·4; Touch; Gemini 3·3, Astra 3·4): a number field brings up the number keypad. 61% of mobile sites get at least one field wrong ([Baymard](https://baymard.com/blog/ux-statistics)). Forgiving inputs and One-time codes set it, but only in their notes.
8. **Accent-free search** (3·4; Missing feature; Gemini 3·4): "cafe" finds "Café". [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
9. **Scroll edge shadows** (3·4; Layout; Gemini 3·4): a clipped edge shows a shadow while more lies beyond it, where scrollbars are hidden. [NN/g](https://www.nngroup.com/articles/horizontal-scrolling/)
10. **Natural sorting** (3·4; Missing feature; Gemini 3·4): "Lesson 2" sorts before "Lesson 10". [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
11. **Equal cookie choices** (3·4; Words; Astra 3·4): rejecting optional cookies takes one press, like accepting. 30.66% of banners offered both in 2024 ([study](https://arxiv.org/abs/2606.31485))
12. **Weighted ratings** (3·4; Missing feature; Astra 3·4): sorting by rating counts how many people rated. 64% ignore it ([Baymard](https://baymard.com/research-articles/sort-by-customer-ratings))
13. **Unit prices** (3·4; Words; Astra 3·4): pack sizes show a price per 100 ml. 81% omit it ([Baymard](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux))
14. **Visible sizes** (3·4; Layout; Astra 3·4): every size and whether it is in stock shows without opening a dropdown. 57% hide them ([Baymard](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux))
15. **Helpful no results** (3·3; Words; Opus 3·3, Gemini 3·4): an empty search offers a spelling fix or the filter to remove. [Baymard](https://baymard.com/research-articles/no-results-page), [NN/g](https://www.nngroup.com/articles/search-no-results-serp/)
16. **Steady viewport height** (3·3; Layout; Opus 3·3, Gemini 4·3): a full-height screen uses `svh` or `dvh`, so its bottom button is not under the phone browser's toolbar. [web.dev](https://web.dev/blog/viewport-units)
17. **Lasting labels** (3·3; Words; Opus 3·3, Gemini 3·3): a field's label and format hint stay outside it, instead of a placeholder that goes at the first key. [NN/g](https://www.nngroup.com/articles/form-design-placeholders/)
18. **Named time zones** (3·3; Words; Opus 3·2, Gemini 4·3): an event time shows in the viewer's zone, with the zone named. [W3C](https://www.w3.org/TR/timezone/)
19. **Steady submit button** (3·3; Layout; Opus 3·3): an error shown on blur does not push the button from under a click. [Vaadin #5267](https://github.com/vaadin/flow-components/issues/5267)
20. **Safe file drop** (3·3; Intent; Opus 3·3): a file dropped just outside the drop zone is caught, instead of the browser opening it over the form. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop)
21. **Labelled icons** (3·3; Words; Opus 3·3): toolbar icons carry words. Contested. [NN/g](https://www.nngroup.com/articles/icon-usability/)
22. **State in the address** (3·3; Missing feature; Gemini 3·3): filters, sort and tab live in the URL, so Reload and a shared link keep them. [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
23. **Positive checkboxes** (3·3; Words; Gemini 3·3): a tick always means on, never "Do not email me". [NN/g](https://www.nngroup.com/articles/checkboxes-vs-radio-buttons/)
24. **Scrim over photos** (3·3; Polish; Gemini 3·3): text over a photo sits on a soft shade, so it reads on snow as well as at dusk. [WCAG 1.4.3](https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html)
25. **Clean pasted text** (3·3; Missing feature; Gemini 3·3): text pasted from a web page keeps bold and links but drops its fonts and highlights. [ProseMirror](https://prosemirror.net/docs/ref/)
26. **Frozen first column** (3·3; Layout; Gemini 3·3): row names stay put while a wide table scrolls sideways. [NN/g](https://www.nngroup.com/articles/data-tables/)
27. **Wrap long strings** (3·3; Layout; Gemini 3·3): a long link breaks inside its bubble instead of pushing past it. [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap)
28. **Instant cached views** (3·3; Speed; Gemini 3·3): going back to a list shows it at once and refreshes it quietly. [web.dev](https://web.dev/articles/stale-while-revalidate)
29. **Remembered volume** (3·3; Sound; Gemini 3·3): the next clip plays at the volume you chose, not at full. [MDN volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume)
30. **Message direction** (3·3; Layout; Astra 3·3): each message follows its own writing direction, so Arabic punctuation stays in place. [W3C](https://www.w3.org/International/questions/qa-html-dir.en.html)
31. **Searchable accordions** (3·3; Layout; Astra 3·3): finding text on the page opens the closed section that holds it. [Chrome hidden=until-found](https://developer.chrome.com/docs/css-ui/hidden-until-found)
32. **Arrival dates** (3·3; Words; Astra 3·3): delivery options say the day the order arrives. 48% give only a speed ([Baymard](https://baymard.com/research/checkout-usability))
33. **Sign-in return** (3·3; Intent; Astra 3·3): signing in returns you to the action that asked for it. 34% do not ([Baymard](https://baymard.com/research-articles/account-sign-in-flows))
34. **Applied filters** (3·3; Layout; Astra 3·3): active filters stay above the results, each one removable. 28% show no overview ([Baymard](https://baymard.com/research-articles/how-to-design-applied-filters))
35. **Keep early typing** (4·2; Speed; Astra 4·2): text typed before the page finishes loading survives it. [Vue #14403](https://github.com/vuejs/core/issues/14403), [Next.js #85782](https://github.com/vercel/next.js/issues/85782)
36. **Headphone pause** (3·2; Sound; Astra 3·2): playback pauses when headphones disconnect. [Android](https://developer.android.com/media/platform/output)
37. **No sticky hover** (2·3; Touch; Opus 2·3, Gemini 2·4): a tapped button does not stay lit on a phone. Tailwind changed its default in v4 ([Tailwind](https://tailwindcss.com/docs/upgrade-guide), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover))
38. **Early uploads** (2·3; Speed; Opus 2·3): a file starts uploading when it is picked. [Uppy](https://uppy.io/docs/uppy/) waits by default
39. **Matched fallback fonts** (2·3; Speed; Opus 2·3): the stand-in font is sized like the web font, so text does not jump when it arrives. [Chrome](https://developer.chrome.com/blog/font-fallbacks)
40. **Unambiguous dates** (2·3; Words; Opus 2·3): "2 March 2026", not "02/03/26". [GOV.UK style](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style)
41. **Calm frequent actions** (2·3; Motion; Opus 2·3): a menu opened hundreds of times a day appears without animation. Contested. [Emil Kowalski](https://emilkowal.ski/ui/you-dont-need-animations)
42. **Right-aligned numbers** (2·3; Polish; Opus 2·3): number columns line up by place value. [GOV.UK table](https://design-system.service.gov.uk/components/table/)
43. **Paste to attach** (2·3; Missing feature; Opus 2·3): a pasted screenshot attaches to the message. [MDN paste](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event)
44. **Touch magnifier** (2·3; Touch; Astra 2·3): a small view above the finger shows the point under it. [CHI 2007](https://www.dgp.toronto.edu/papers/dvogel_CHI2007.pdf)
45. **Whole characters** (2·3; Polish; Astra 2·3): a counter counts 👩‍💻 as one. [Unicode UAX 29](https://www.unicode.org/reports/tr29/)
46. **Context replay** (2·3; Sound; Astra 2·3): speech resumes a few seconds back after a long pause. [Pocket Casts](https://support.pocketcasts.com/knowledge-base/general-settings/)
47. **Safe-area insets** (2·2; Layout; Opus 2·2, Gemini 3·3): a bottom bar clears the iPhone home indicator. [WebKit](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)
48. **Main image first** (2·2; Speed; Astra 2·2): the main photo loads at once while the rest wait. 16–17% of pages lazy-load it ([Web Almanac 2025](https://almanac.httparchive.org/en/2025/performance))
49. **Ellipsis means more** (1·3; Words; Opus 1·3): "Export…" opens a dialog, "Delete" acts at once. [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/menus)
50. **Quiet double-clicks** (1·3; Polish; Opus 1·3): pressing + fast does not select the number beside it. [MDN user-select](https://developer.mozilla.org/en-US/docs/Web/CSS/user-select)
51. **Curly quotes** (1·3; Polish; Opus 1·3): ’ “ ” and —, not ' " and --. [Practical Typography](https://practicaltypography.com/straight-and-curly-quotes.html)

## Left out

These fail one of the four tests. Scores are kept for reference.
- **Reduced motion** (4·3; owner): Without and With look the same unless the system setting is on.
- **Manual entry** (4·3; owner): obvious, and little to see.
- **Type the date** (3·3; owner): obvious, and little to see.
- **Password paste** (4·2; owner): obvious, and browsers allow paste unless a site blocks it.
- **Conflicting edits** (3·3): needs a second person, so it does not fit in a card. Astra would seed an earlier save of your own instead.
- **Release to act** (3·1): nearly every product gets it right, since native buttons do it ([WCAG G212](https://www.w3.org/WAI/WCAG22/Techniques/general/G212)).

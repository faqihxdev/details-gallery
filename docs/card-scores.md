# Card scores

## The tests

A detail gets a card only if it passes all four tests, the same ones as `/docs#choosing`. The deck is for the people and agents who build screens, so they get a detail right the first time without being told.
1. **You can see it.** Without and With look or feel different on screen. A stand-in is fine: a drawn hand for reach, a shown keyboard, a sound. A difference only in the code, a screen reader, or after a setting changes fails.
2. **Builders miss it unless told.** Asked for the screen in plain words, without the detail named, a capable developer or agent would usually leave it out or get it wrong. It fails when the browser gives it for free (a focus ring, a `<label>`) or when anyone would build it anyway (a date field you can type in).
3. **It makes a real difference.** People feel it: a slip avoided, work kept, less waiting, less hunting. A difference only developers notice fails.
4. **It fits in a card.** One screen and one person, with nothing to change behind the screen and no long setup.

Good products having a detail counts for it, not against it. Sources back a score but are not required. A detail that only repeats a card or another candidate fails.

Any kind passes: intent, feedback, layout, polish, words, speed, touch, sound, a missing feature. Contested details pass, with the disagreement in the notes. Intent, Feedback and Layout are the kinds in the deck so far:
- **Intent**: the same input could mean two things, and the app acts on the one the person meant. Safe triangle is the model: a pointer crossing another item could mean "open that" or "I am passing through to the submenu".
- **Feedback**: the app shows what it is doing, honestly and at the moment it helps.
- **Layout**: controls sit where hands and eyes can reach them, and stay there. Thumb reach is the model: a main action the thumb holding the phone cannot reach costs a shift of grip on every press.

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

On 2026-12-20 Opus 5.5, Gemini 4 Neon and Astra 6.3 each re-checked the rest against the four tests, and a detail stays only when all three pass it. Conflicting edits, Keep valid answers, Reveal password and Pointer capture did not, and moved to "Left out". Patient toasts dropped to Neglect 2, since MUI Snackbar and Radix Toast already pause on hover and focus.

1. **Focus after delete** (Cost 4, Neglect 4; Intent; Opus 4·4): when a row is deleted, focus moves to the next row, or the previous one if it was last, instead of falling to the page. No library does it for you. [Adrian Roselli](https://adrianroselli.com/2023/08/where-to-put-focus-when-deleting-a-thing.html), [Lightning Design System](https://lightningdesignsystem.com/accessibility/guidelines/global-focus). Fit: Focus return already shows it, after Delete in its dialog.
2. **Drag-safe backdrops** (Cost 3, Neglect 3; Intent; Opus 3·3, Gemini 4·3): selecting text in a dialog and releasing outside it does not close the dialog. Fixed in [PrimeVue](https://www.github.com/primefaces/primevue/pull/5160) and [Bluesky](https://github.com/bluesky-social/social-app/pull/6097), still reported elsewhere
3. **Follow new messages** (Cost 3, Neglect 3; Intent; Gemini 3·3, Astra 3·3): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
4. **Dirty dialog guard** (Cost 3, Neglect 3; Intent; Gemini 4·4): an untouched dialog closes on Escape or outside click, and an edited one asks first. Radix, Headless UI and MUI close regardless by default.
5. **Back closes previews** (Cost 3, Neglect 3; Intent; Astra 3·3): Back closes a full-screen photo instead of leaving the album. 37% of shops in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
6. **Keep the query** (Cost 3, Neglect 3; Intent; Astra 3·3): the search box above the results still holds what you searched. Cleared on 33% of desktop and 42% of mobile sites in 2021 ([Baymard](https://baymard.com/research-articles/persist-search-queries))
7. **Literal usernames** (Cost 3, Neglect 3; Intent; Opus 3·3): username, email and code fields turn off autocapitalise and autocorrect, so what you typed is what is sent. Fixed late in WordPress, reported against Auth0
8. **Axis locking** (Cost 3, Neglect 3; Intent; Gemini 3·4): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
9. **Delayed list removal** (Cost 3, Neglect 3; Feedback; Gemini 3·4): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
10. **Two-step Backspace** (Cost 3, Neglect 3; Intent; Gemini 3·4): the first Backspace in an empty recipient field highlights the last chip, and the second removes it. [React-Select](https://react-select.com/props) and MUI remove it at once by default
11. **Passive map scroll** (Cost 3, Neglect 3; Intent; Gemini 3·3): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
12. **Middle truncation** (Cost 2, Neglect 4; Feedback; Gemini 3·4): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
13. **Resting pointer** (Cost 2, Neglect 4; Intent; Opus 2·4): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
14. **Selectable cards** (Cost 2, Neglect 4; Intent; Opus 2·4): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
15. **Patient toasts** (Cost 3, Neglect 2; Feedback; Opus 3·3, Gemini 4·3, Astra 2·3): a toast's timer pauses while it is hovered or focused, and errors wait to be closed. [MUI Snackbar](https://mui.com/material-ui/react-snackbar/) and [Radix Toast](https://www.radix-ui.com/primitives/docs/components/toast) already pause on hover and focus, so the card would rest on errors that wait to be closed. Fit: Undo over confirm already shows the pause.
16. **Layered Escape** (Cost 3, Neglect 2; Intent; Opus 3·2, Gemini 4·3, Astra 3·2): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
17. **Typing-safe shortcuts** (Cost 3, Neglect 2; Intent; Opus 3·2, Astra 3·2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
18. **Edge scrolling** (Cost 3, Neglect 2; Intent; Astra 3·2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
19. **Contained scroll** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 3·3, Astra 2·3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
20. **Flick to dismiss** (Cost 2, Neglect 3; Intent; Opus 2·3, Gemini 2·4): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
21. **Keep the extension** (Cost 2, Neglect 3; Intent; Astra 2·3): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
22. **No click-through** (Cost 2, Neglect 3; Intent; Opus 2·3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
23. **Steady accordions** (Cost 2, Neglect 3; Intent; Opus 2·4): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
24. **Enter key hints** (Cost 1, Neglect 4; Feedback; Opus 1·4): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
## Added by the four tests

The intent-or-feedback test left these out. They pass the four tests, so they are candidates now. "Owner" marks the owner's own call; the rest were sorted by the tests.

**Scored**, with the first round's Cost·Neglect. Kind and sources still to be filled in.
- **Keyboard reordering** (4·4; owner): anything draggable can also be moved with the keyboard or a Move button.
- **Unobscured focus** (4·3): a control focused behind a sticky header scrolls into view.
- **Actions without hover** (4·3): hover-only row actions also appear on focus and on touch screens.
- **Hidden means unfocusable** (4·3): a closed menu's links leave the Tab order.
- **Skip link** (3·4; owner): the first Tab offers "Skip to content".
- **Keyboard-aware sheets** (3·3; owner): a bottom sheet rises with the phone keyboard.
- **Slider precision** (3·3): a slider gives room where values cluster.
- **Shift-click ranges** (2·3; owner): Shift-click selects every row since the last click.
- **Steady scrollbar** (2·3; owner): opening a dialog does not shift the page sideways.
- **No focus zoom** (2·3; owner): iOS does not zoom the page when a field is focused.
- **Roving focus** (2·3): a toolbar is one Tab stop, with the arrow keys inside it.

**Scored by Opus**, all the owner's. Kind and sources still to be filled in.
- **Specific button words** (3·3): a button says "Delete 3 files", not "OK".
- **Prefetch on intent** (2·3): a link starts loading while the pointer rests on it, so the page opens at once.
- **Steady digits** (2·3): changing numbers use equal-width digits, so a timer or a price does not jitter.
- **Balanced headings** (1·3): a two-line heading splits evenly instead of leaving one word on its own.
- **Concentric corners** (1·3): a rounded box inside a rounded box has a smaller radius, so the gap stays even.
- **Optical alignment** (1·3): an icon or a play triangle is nudged to look centred, not just measure centred.

## Found under the four tests

On 2026-12-20 Opus 5.5, Gemini 4 Neon and Astra 6.3 each proposed up to 20 details on their own, mostly of the kinds the first search left out. Merged, that came to 51. The owner left out the two that only show at a larger text size. Then each model voted on all 49, and the 29 below passed with all three; the other 20 are in "Left out". The first score is the merged one. After the kind come the models that proposed the detail, with their scores. Within a score, details more models proposed come first. "Check" marks a detail that may clash with one of the owner's calls. Neglect without a study behind it is judgement.

1. **One name field** (4·4; Words; Astra 4·4): one field takes a whole name, including a name of one word. 89% of checkouts split it ([Baymard](https://baymard.com/research-articles/checkout-flow-average-form-fields), [GOV.UK names](https://design-system.service.gov.uk/patterns/names/))
2. **Not colour alone** (4·3; Polish; Gemini 4·3, Astra 4·3): status dots carry a shape, and chart lines carry their own names, so nothing depends on telling red from green. [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html), [ONS chart elements](https://service-manual.ons.gov.uk/data-visualisation/build-specifications/chart-elements)
3. **Specific errors** (3·4; Words; Opus 3·3, Astra 3·4): an error names the fault and the fix, such as "Enter a date in the past", not "Invalid input". 98% of sites lack them ([Baymard](https://baymard.com/research-articles/adaptive-validation-error-messages), [GOV.UK error message](https://design-system.service.gov.uk/components/error-message/))
4. **Matching keyboards** (3·4; Touch; Gemini 3·3, Astra 3·4): a number field brings up the number keypad. 61% of mobile sites get at least one field wrong ([Baymard](https://baymard.com/blog/ux-statistics)). Forgiving inputs and One-time codes set it, but only in their notes.
5. **Accent-free search** (3·4; Missing feature; Gemini 3·4): "cafe" finds "Café". [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
6. **Scroll edge shadows** (3·4; Layout; Gemini 3·4): a clipped edge shows a shadow while more lies beyond it, where scrollbars are hidden. [NN/g](https://www.nngroup.com/articles/horizontal-scrolling/)
7. **Natural sorting** (3·4; Missing feature; Gemini 3·4): "Lesson 2" sorts before "Lesson 10". [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
8. **Weighted ratings** (3·4; Missing feature; Astra 3·4): sorting by rating counts how many people rated. 64% ignore it ([Baymard](https://baymard.com/research-articles/sort-by-customer-ratings))
9. **Helpful no results** (3·3; Words; Opus 3·3, Gemini 3·4): an empty search offers a spelling fix or the filter to remove. [Baymard](https://baymard.com/research-articles/no-results-page), [NN/g](https://www.nngroup.com/articles/search-no-results-serp/)
10. **Steady viewport height** (3·3; Layout; Opus 3·3, Gemini 4·3): a full-height screen uses `svh` or `dvh`, so its bottom button is not under the phone browser's toolbar. [web.dev](https://web.dev/blog/viewport-units)
11. **Lasting labels** (3·3; Words; Opus 3·3, Gemini 3·3): a field's label and format hint stay outside it, instead of a placeholder that goes at the first key. [NN/g](https://www.nngroup.com/articles/form-design-placeholders/)
12. **Named time zones** (3·3; Words; Opus 3·2, Gemini 4·3): an event time shows in the viewer's zone, with the zone named. [W3C](https://www.w3.org/TR/timezone/)
13. **Steady submit button** (3·3; Layout; Opus 3·3): an error shown on blur does not push the button from under a click. [Vaadin #5267](https://github.com/vaadin/flow-components/issues/5267)
14. **Safe file drop** (3·3; Intent; Opus 3·3): a file dropped just outside the drop zone is caught, instead of the browser opening it over the form. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop)
15. **State in the address** (3·3; Missing feature; Gemini 3·3): filters, sort and tab live in the URL, so Reload and a shared link keep them. [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
16. **Clean pasted text** (3·3; Missing feature; Gemini 3·3): text pasted from a web page keeps bold and links but drops its fonts and highlights. [ProseMirror](https://prosemirror.net/docs/ref/)
17. **Frozen first column** (3·3; Layout; Gemini 3·3): row names stay put while a wide table scrolls sideways. [NN/g](https://www.nngroup.com/articles/data-tables/)
18. **Remembered volume** (3·3; Sound; Gemini 3·3): the next clip plays at the volume you chose, not at full. [MDN volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume)
19. **Message direction** (3·3; Layout; Astra 3·3): each message follows its own writing direction, so Arabic punctuation stays in place. [W3C](https://www.w3.org/International/questions/qa-html-dir.en.html)
20. **Sign-in return** (3·3; Intent; Astra 3·3): signing in returns you to the action that asked for it. 34% do not ([Baymard](https://baymard.com/research-articles/account-sign-in-flows))
21. **No sticky hover** (2·3; Touch; Opus 2·3, Gemini 2·4): a tapped button does not stay lit on a phone. Tailwind changed its default in v4 ([Tailwind](https://tailwindcss.com/docs/upgrade-guide), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover))
22. **Early uploads** (2·3; Speed; Opus 2·3): a file starts uploading when it is picked. [Uppy](https://uppy.io/docs/uppy/) waits by default
23. **Matched fallback fonts** (2·3; Speed; Opus 2·3): the stand-in font is sized like the web font, so text does not jump when it arrives. [Chrome](https://developer.chrome.com/blog/font-fallbacks)
24. **Unambiguous dates** (2·3; Words; Opus 2·3): "2 March 2026", not "02/03/26". [GOV.UK style](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style)
25. **Calm frequent actions** (2·3; Motion; Opus 2·3): a menu opened hundreds of times a day appears without animation. Contested. [Emil Kowalski](https://emilkowal.ski/ui/you-dont-need-animations)
26. **Right-aligned numbers** (2·3; Polish; Opus 2·3): number columns line up by place value. [GOV.UK table](https://design-system.service.gov.uk/components/table/)
27. **Ellipsis means more** (1·3; Words; Opus 1·3): "Export…" opens a dialog, "Delete" acts at once. [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/menus)
28. **Quiet double-clicks** (1·3; Polish; Opus 1·3): pressing + fast does not select the number beside it. [MDN user-select](https://developer.mozilla.org/en-US/docs/Web/CSS/user-select)
29. **Curly quotes** (1·3; Polish; Opus 1·3): ’ “ ” and —, not ' " and --. [Practical Typography](https://practicaltypography.com/straight-and-curly-quotes.html)

## Left out

These did not pass, by the owner's call or because at least one of the three models failed them. Scores are kept for reference.
- **Focus rings** (4·3; owner): the browser draws them for free.
- **Linked labels** (4·3; owner): a `<label>` does it for free.
- **Real links** (3·3; owner): the obvious element, and the difference is in the browser's own menus.
- **Resumable uploads** (3·3; owner): the server has to change, which is beyond one screen and one prompt.
- **Edge-aware popovers** (3·2; owner): menu libraries flip at the edge for free.
- **Haptics and sound** (1·3; owner): niche, and a builder who needs it will ask.
- **Reduced motion** (4·3; owner): Without and With look the same unless the system setting is on.
- **Manual entry** (4·3; owner): obvious, and little to see.
- **Type the date** (3·3; owner): obvious, and little to see.
- **Password paste** (4·2; owner): obvious, and browsers allow paste unless a site blocks it.
- **Keep valid answers** (3·3): Gemini found it obvious, since client-side forms keep valid answers unless they reload.
- **Reveal password** (2·4): Astra found it obvious, a sign-in control most teams know.
- **Pointer capture** (3·1): Opus found that native sliders and the main slider libraries already capture the pointer.
- **Zoom-safe layout** (4·3; owner): like Reduced motion, it looks the same until the text size changes.
- **Short-screen headers** (4·3; owner): the same as Zoom-safe layout.
- **Reachable dialog buttons** (4·3): Astra: obvious, and native dialogs already scroll.
- **Equal cookie choices** (3·4): all three: a hidden Reject is a business choice, not a missed detail.
- **Unit prices** (3·4): Opus and Gemini: only grocery and retail.
- **Visible sizes** (3·4): Opus and Gemini: only clothing and shoe shops.
- **Labelled icons** (3·3): Astra: words are the first fix anyone tries.
- **Positive checkboxes** (3·3): Opus and Gemini: good products rarely ship it, and where they do it is on purpose.
- **Scrim over photos** (3·3): Opus and Astra: designers shade a photo under text without being told.
- **Wrap long strings** (3·3): Opus: good products already wrap long links.
- **Instant cached views** (3·3): Opus: data libraries and routers cache by default.
- **Searchable accordions** (3·3): Opus: it shows only with the browser's own Find bar, which a card cannot show.
- **Arrival dates** (3·3): Opus and Gemini: only shops.
- **Applied filters** (3·3): Opus and Gemini: 72% of shops already show them.
- **Keep early typing** (4·2): Gemini: framework bugs, since fixed, and plain forms keep the text.
- **Headphone pause** (3·2): Opus and Gemini: the platform and good players already pause.
- **Paste to attach** (2·3): Astra and Gemini: obvious, and good message boxes already do it.
- **Touch magnifier** (2·3): Gemini: phones give text a magnifier for free, and apps use bigger targets instead.
- **Whole characters** (2·3): Opus: Soft limits already shows a character counter.
- **Context replay** (2·3): Opus: only podcast and audiobook players.
- **Safe-area insets** (2·2): Gemini: pages clear the home indicator unless they opt out.
- **Main image first** (2·2): Opus and Gemini: 83–84% of pages already load it first, and only developers notice.
- **Real buttons** (4·2): all three: the obvious starting point, and the same lesson as Real links.
- **Combined filters** (3·2): all three: 85–86% of shops already allow it (Baymard).
- **Growing text areas** (2·3): Astra: the obvious answer to running out of room.
- **Conflicting edits** (3·3): needs a second person, so it does not fit in a card. Astra would seed an earlier save of your own instead.
- **Release to act** (3·1): nearly every product gets it right, since native buttons do it ([WCAG G212](https://www.w3.org/WAI/WCAG22/Techniques/general/G212)).

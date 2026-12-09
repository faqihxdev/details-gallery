# Card scores

Every detail is scored 1 to 4 on two axes. Lists run from the top-right corner (Cost 4, Neglect 4) outwards, by distance from it, with ties going to the higher Cost.

**Cost**: how much worse the experience is without the detail, meaning how often people hit the problem times how bad it is when they do.
1. Barely noticed.
2. Small friction, now and then.
3. Regular friction, or an occasional real loss.
4. Blocks people, loses their work or trust, or shuts some people out.

**Neglect**: of good, well-known products, how many ship without it.
1. Nearly all get it right, often for free from the platform.
2. Most get it right.
3. Many miss it.
4. Most miss it, good teams included.

## In the deck

1. **Generous hit targets** (Cost 4, Neglect 3): small icons with tiny hit areas get mis-tapped on phones and shut out people with shaky hands; many icon bars still size the target to the glyph.
2. **Forgiving inputs** (Cost 4, Neglect 3): a phone or card number rejected for its spaces stops people at the last step of a form; many forms still reject them.
3. **Focus return** (Cost 4, Neglect 3): keyboard and screen reader users are thrown to the top of the page after every dialog; dialog libraries handle it, but hand-built dialogs often do not.
4. **Safe triangle** (Cost 3, Neglect 3): a submenu that closes on a diagonal move is hit on every trip through a nested menu; operating systems do this, many web menus do not.
5. **Undo over confirm** (Cost 3, Neglect 3): people click through confirmations without reading and still lose things; many products still put a dialog before every delete.
6. **Patient validation** (Cost 3, Neglect 3): errors shouting at people while they type are met in almost every form; many forms validate on every key press.
7. **Scroll memory** (Cost 3, Neglect 3): losing your place in a long list is a regular frustration; many single-page apps reset the scroll on Back.
8. **One-time codes** (Cost 3, Neglect 3): a code that will not paste or autofill means retyping it, sometimes after it expires; many six-box fields are six separate inputs.
9. **Enabled submit** (Cost 3, Neglect 3): a greyed-out button that does not say why can leave people stuck; the pattern is common.
10. **Still carousels** (Cost 3, Neglect 3): text that slides away before it is read is a regular annoyance and a barrier for slow readers; many hero carousels still run on a timer.
11. **Busy buttons** (Cost 4, Neglect 2): a second press can pay twice or post twice; most good products already guard against it.
12. **Interruptible motion** (Cost 2, Neglect 4): a panel that finishes its run before reversing feels sluggish; most web animation cannot be reversed from its current speed, even in good products.
13. **Delayed spinners** (Cost 2, Neglect 4): a spinner flashing for a moment makes a fast action feel slow; most spinners appear at once.
14. **Drag dead zone** (Cost 3, Neglect 2): a click that turns into a small drag can move something by accident; most drag libraries have a threshold, though some need it switched on.
15. **Skeleton screens** (Cost 3, Neglect 2): content that jumps as it loads leads to misclicks; most good products now hold the layout.
16. **Latest results** (Cost 2, Neglect 3): stale results show only on a slow connection, but then they mislead; many hand-built search boxes do not cancel old requests.
17. **Tooltip warmup** (Cost 2, Neglect 3): waiting again for every neighbouring tooltip is small friction; many tooltip libraries leave grouping out or off.
18. **Optimistic updates** (Cost 2, Neglect 2): waiting on the server for a like or a tick feels slow; most good products already update at once.
19. **Anchored motion** (Cost 1, Neglect 3): a menu that appears from nowhere is barely noticed; many menus simply fade in.

## Candidates

Opus 5.5, Gemini 4 Neon and Astra 6.2 each proposed 30 details on their own; this list merges them. The scores are the final ones, set against the same anchors as the deck above. After each name come the models that proposed it, with their scores as Cost·Neglect. Within a score, details more models proposed come first. "Fit" flags a detail that would make an awkward card.

Losing work scores Cost 4 when an ordinary action loses it (a reload, Back, a timeout) and Cost 3 when it takes a slip (a stray click, a rare clash).

1. **Keyboard reordering** (Cost 4, Neglect 4; Gemini 4·4, Astra 4·3): anything that can be dragged can also be moved with the keyboard or a Move button. [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [Atlassian](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines)
2. **Focus after delete** (Cost 4, Neglect 4; Opus 4·4): when a row is deleted, focus moves to the next row, or the previous one if it was last, instead of falling to the page. No library does it for you. [Adrian Roselli](https://adrianroselli.com/2023/08/where-to-put-focus-when-deleting-a-thing.html), [Lightning Design System](https://lightningdesignsystem.com/accessibility/guidelines/global-focus)
3. **Unobscured focus** (Cost 4, Neglect 3; Opus 4·3, Gemini 4·4, Astra 4·3): a control focused behind a sticky header or footer scrolls into view. [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), reported on Shopify's Dawn theme and Wikipedia
4. **Kept drafts** (Cost 4, Neglect 3; Opus 4·3, Gemini 4·3, Astra 4·3): typed text survives a reload, Back or switching to another thread, and is cleared once sent. [GitHub session-resume](https://github.com/github/session-resume)
5. **IME-safe Enter** (Cost 4, Neglect 3; Gemini 4·3, Astra 4·3): the Enter that confirms a word in a Japanese, Chinese or Korean input method never sends the message. [MDN isComposing](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing), reports against [Kagi](https://kagifeedback.org/d/3406) and [Cursor](https://forum.cursor.com/t/japanese-ime-input-causes-unintended-chat-submission-when-pressing-enter-key-in-browser-version-agent/132905)
6. **Actions without hover** (Cost 4, Neglect 3; Opus 4·3): row actions that appear on hover also appear on focus, and stay visible on touch screens. [Chrome guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/user-experience/natural-interactions), WordPress and Netflix reports
7. **Timeout warnings** (Cost 4, Neglect 3; Opus 4·3): before a session expires, a countdown offers Extend, and nothing typed is lost. WCAG 2.2.1; the [DWP](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) and [MOJ](https://design-patterns.service.justice.gov.uk/components/timeout-warning) design systems each had to build one
8. **Linked labels** (Cost 4, Neglect 3; Opus 4·3): clicking a checkbox's text ticks it, and screen readers announce its name. Missing labels on 48% of top home pages ([WebAIM Million](https://webaim.org/projects/million/))
9. **Hoverable popovers** (Cost 4, Neglect 3; Gemini 4·4): a hover popup stays open when the pointer moves onto it, and Escape closes it. [WCAG 1.4.13](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
10. **Manual entry** (Cost 4, Neglect 3; Astra 4·3): when a lookup cannot find the answer, people can type their own. [GOV.UK addresses](https://design-system.service.gov.uk/patterns/addresses/)
11. **Hidden means unfocusable** (Cost 4, Neglect 3; Astra 4·2): a closed menu's links leave the Tab order until it opens. UK public sector monitoring found focus entering closed menus ([report](https://www.gov.uk/government/publications/accessibility-monitoring-of-public-sector-websites-and-mobile-apps-from-2022-to-2024/accessibility-monitoring-of-public-sector-websites-and-mobile-apps-from-2022-to-2024))
12. **Focus rings** (Cost 4, Neglect 3; Gemini 4·3): keyboard focus always shows a clear ring, through `:focus-visible`, never `outline: none`. [WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html). Fit: hygiene that applies to every control, so it is hard to show as one detail.
13. **Reduced motion** (Cost 4, Neglect 3; Gemini 4·3): large slides and zooms become fades when the system asks for less motion. Used on about half of mobile sites ([Web Almanac 2024](https://almanac.httparchive.org/en/2024/accessibility)). Fit: a site-wide setting, not one detail.
14. **Steady caret** (Cost 3, Neglect 4; Opus 3·4, Gemini 3·4): when a field reformats as you type, the caret stays by the character you typed. Bugs in [ngx-mask](https://www.github.com/JsDaddy/ngx-mask/issues/1344), [imask](https://www.github.com/uNmAnNeR/imaskjs/issues/916) and others
15. **Skip link** (Cost 3, Neglect 4; Astra 3·4): the first Tab offers "Skip to content". Found on 17% of top home pages ([WebAIM Million](https://webaim.org/projects/million/))
16. **Editable suggestions** (Cost 3, Neglect 4; Astra 3·4): arrowing to a search suggestion puts it in the field, so you can keep typing. Missing on 58% of tested shops ([Baymard](https://baymard.com/research-articles/copy-search-suggestion-to-search-field))
17. **Edit in place** (Cost 3, Neglect 4; Astra 3·4): a review screen lets you fix one answer where it is, instead of sending you back through the steps. 68% send people back ([Baymard](https://baymard.com/checkout-usability/benchmark/step-type/order-review)). Fit: a step in a flow, bigger than most cards.
18. **Soft limits** (Cost 3, Neglect 3; Opus 3·3, Gemini 3·4, Astra 3·3): a field over its limit keeps the whole paste, marks the excess and counts down, instead of cutting silently. [GOV.UK character count](https://design-system.service.gov.uk/components/character-count/)
19. **Scroll-safe numbers** (Cost 3, Neglect 3; Opus 3·3, Gemini 4·4, Astra 3·3): scrolling the page over a number field never changes its value. [GOV.UK](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/), [Carbon #11982](https://github.com/carbon-design-system/carbon/issues/11982)
20. **Type to select** (Cost 3, Neglect 3; Opus 3·3, Gemini 3·3, Astra 2·3): typing "por" in an open custom select jumps to Portugal, as a native one does. [APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
21. **Patient toasts** (Cost 3, Neglect 3; Opus 3·3, Gemini 4·3, Astra 2·3): a toast's timer pauses while it is hovered or focused, and errors wait to be closed. [MUI Snackbar](https://mui.com/material-ui/react-snackbar/) does neither by default. Fit: Undo over confirm already shows the pause.
22. **Real links** (Cost 3, Neglect 3; Opus 3·3, Gemini 3·3): anything that goes to a page is a link, so Cmd-click, middle-click and Copy link work. [Remy Sharp](https://remysharp.com/2019/04/04/how-i-failed-the-a), a Shopify admin report
23. **Drag-safe backdrops** (Cost 3, Neglect 3; Opus 3·3, Gemini 4·3): selecting text in a dialog and releasing outside it does not close the dialog. Fixed in [PrimeVue](https://www.github.com/primefaces/primevue/pull/5160) and [Bluesky](https://github.com/bluesky-social/social-app/pull/6097), still reported elsewhere
24. **Follow new messages** (Cost 3, Neglect 3; Gemini 3·3, Astra 3·3): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
25. **Dirty dialog guard** (Cost 3, Neglect 3; Gemini 4·4): an untouched dialog closes on Escape or outside click, and an edited one asks first. Radix, Headless UI and MUI close regardless by default.
26. **Keep valid answers** (Cost 3, Neglect 3; Astra 3·3): a failed submit keeps every answer that was fine. 34% of checkouts clear the card number ([Baymard](https://baymard.com/research-articles/preserve-card-details-on-error))
27. **Back closes previews** (Cost 3, Neglect 3; Astra 3·3): Back closes a full-screen photo instead of leaving the album. 37% of shops in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
28. **Type the date** (Cost 3, Neglect 3; Astra 3·3): a date field takes a typed date, instead of eighteen taps on next month. [USWDS](https://designsystem.digital.gov/components/date-range-picker/)
29. **Keep the query** (Cost 3, Neglect 3; Astra 3·3): the search box above the results still holds what you searched. Cleared on 33% of desktop and 42% of mobile sites in 2021 ([Baymard](https://baymard.com/research-articles/persist-search-queries))
30. **Literal usernames** (Cost 3, Neglect 3; Opus 3·3): username, email and code fields turn off autocapitalise and autocorrect. Fixed late in WordPress, reported against Auth0
31. **Keyboard-aware sheets** (Cost 3, Neglect 3; Opus 3·3): a bottom sheet rises with the phone keyboard, so its field and button stay visible. Open WebKit bugs
32. **Axis locking** (Cost 3, Neglect 3; Gemini 3·4): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
33. **Delayed list removal** (Cost 3, Neglect 3; Gemini 3·4): a ticked item stays in a filtered list for a moment, instead of vanishing and pulling the next row under the pointer. Judgement.
34. **Two-step Backspace** (Cost 3, Neglect 3; Gemini 3·4): the first Backspace in an empty recipient field highlights the last chip, and the second removes it. [React-Select](https://react-select.com/props) and MUI remove it at once by default
35. **Passive map scroll** (Cost 3, Neglect 3; Gemini 3·3): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
36. **Conflicting edits** (Cost 3, Neglect 3; Astra 4·3): when two people save the same field, the second sees both versions instead of overwriting. [MediaWiki](https://www.mediawiki.org/wiki/Help:Edit_conflict). Fit: needs two people in the demo.
37. **Resumable uploads** (Cost 3, Neglect 3; Astra 3·3): a broken upload carries on from where it stopped. [tus](https://tus.io/demo). Fit: hard to feel without a real network.
38. **Slider precision** (Cost 3, Neglect 3; Astra 3·4): a slider gives room where values cluster. 83% of shops in 2015 ([Baymard](https://baymard.com/research-articles/slider-interfaces)); Neglect lowered as the data is old
39. **Real buttons** (Cost 4, Neglect 2; Opus 4·2): anything clickable that is not a link is a button, so Tab reaches it and Space presses it. Component libraries get it right by default. Judgement.
40. **Password paste** (Cost 4, Neglect 2; Gemini 4·3): password fields never block paste. [WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html), [NCSC](https://www.ncsc.gov.uk/collection/passwords); now rare outside banks and airlines
41. **Reveal password** (Cost 2, Neglect 4; Astra 2·4): a Show button reveals the typed password for a correction. 41 of 66 sampled login forms had none ([study](https://faculty.cc.gatech.edu/~frankli/papers/PasswordMasking_CCS24.pdf))
42. **Middle truncation** (Cost 2, Neglect 4; Gemini 3·4): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
43. **Resting pointer** (Cost 2, Neglect 4; Opus 2·4): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
44. **Selectable cards** (Cost 2, Neglect 4; Opus 2·4): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
45. **Layered Escape** (Cost 3, Neglect 2; Opus 3·2, Gemini 4·3, Astra 3·2): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
46. **Pointer capture** (Cost 3, Neglect 2; Opus 3·2, Gemini 3·3): a grabbed slider keeps following the pointer off its track until release. [MDN setPointerCapture](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture)
47. **Typing-safe shortcuts** (Cost 3, Neglect 2; Opus 3·2, Astra 3·2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
48. **Edge scrolling** (Cost 3, Neglect 2; Astra 3·2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
49. **Edge-aware popovers** (Cost 3, Neglect 2; Gemini 3·3): a menu near the screen's edge flips or shifts to stay visible. [Floating UI flip](https://floating-ui.com/docs/flip); Neglect lowered as libraries do it
50. **Combined filters** (Cost 3, Neglect 2; Astra 3·2): two values in one filter, such as Monday and Tuesday, can be on together. Only 15% of shops prevent it ([Baymard](https://baymard.com/research-articles/allow-applying-of-multiple-filter-values))
51. **Shift-click ranges** (Cost 2, Neglect 3; Opus 2·3, Gemini 3·3, Astra 2·3): Shift-clicking a checkbox selects every row since the last click. Judgement.
52. **Contained scroll** (Cost 2, Neglect 3; Opus 2·3, Gemini 3·3, Astra 2·3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
53. **Steady scrollbar** (Cost 2, Neglect 3; Opus 2·3, Gemini 2·4): opening a dialog does not shift the page sideways when its scrollbar goes. [Radix #1100](https://github.com/radix-ui/primitives/discussions/1100)
54. **Flick to dismiss** (Cost 2, Neglect 3; Opus 2·3, Gemini 2·4): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
55. **Roving focus** (Cost 2, Neglect 3; Gemini 3·3): a toolbar is one Tab stop, and the arrow keys move within it. [APG keyboard practices](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
56. **Keep the extension** (Cost 2, Neglect 3; Astra 2·3): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
57. **Growing text areas** (Cost 2, Neglect 3; Opus 2·3): a text area grows with its text up to a limit. [field-sizing](https://developer.chrome.com/docs/css-ui/css-field-sizing)
58. **No focus zoom** (Cost 2, Neglect 3; Opus 2·3): fields use 16 px text, so iOS does not zoom the page on focus. Fixed late in GitLab, reported in HeroUI and Base UI
59. **No click-through** (Cost 2, Neglect 3; Opus 2·3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
60. **Steady accordions** (Cost 2, Neglect 3; Opus 2·4): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
61. **Enter key hints** (Cost 1, Neglect 4; Opus 1·4): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
62. **Release to act** (Cost 3, Neglect 1; Astra 3·1): a button acts on release, so sliding off it cancels. Native buttons do it ([WCAG G212](https://www.w3.org/WAI/WCAG22/Techniques/general/G212))

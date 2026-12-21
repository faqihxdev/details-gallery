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

Scores are the middle of the three models' scores (2026-12-20). `RANKED` in `src/cards/deck.ts` and the skill for agents follow this order. The gallery opens with the owner's five picks (Safe triangle, Scroll memory, Thumb reach, Skeleton screens, Tooltip warmup), then this order.

1. **Unobscured focus** (Cost 4, Miss 4; Layout): a link that takes focus behind a sticky header or cookie bar stays hidden, so keyboard users lose their place; most sticky bars leave `scroll-padding` unset. [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)
2. **Kept drafts** (Cost 4, Miss 4; Intent): text lost to a reload, Back or a switch of thread has to be written again; many message boxes keep nothing. [GitHub session-resume](https://github.com/github/session-resume)
3. **IME-safe Enter** (Cost 4, Miss 4; Intent): for people writing Japanese, Chinese or Korean, the Enter that confirms a word sends half a message; many chat boxes ignore `isComposing`. Reports against [Kagi](https://kagifeedback.org/d/3406) and [Cursor](https://forum.cursor.com/t/japanese-ime-input-causes-unintended-chat-submission-when-pressing-enter-key-in-browser-version-agent/132905)
4. **Timeout warnings** (Cost 4, Miss 4; Feedback): a session that ends without warning loses what was typed; many signed-in services give no countdown. WCAG 2.2.1; the [DWP](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) and [MOJ](https://design-patterns.service.justice.gov.uk/components/timeout-warning) design systems each had to build one
5. **Keyboard reordering** (Cost 4, Miss 4; Input): a list that moves only by dragging shuts out keyboard and switch users; most hand-built drag lists have no other way. [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
6. **Generous hit targets** (Cost 4, Miss 3; Intent): small icons with tiny hit areas get mis-tapped on phones and shut out people with shaky hands; many icon bars still size the target to the glyph.
7. **Focus return** (Cost 4, Miss 3; Intent): keyboard and screen reader users are thrown to the top of the page after every dialog; dialog libraries handle it, but hand-built dialogs often do not.
8. **Actions without hover** (Cost 4, Miss 3; Input): row buttons that show only under the mouse are out of sight on keyboard focus and missing on touch screens; many lists and tables hide them that way.
9. **One name field** (Cost 4, Miss 3; Intent): a required first and last name refuses a name of one word and reverses one written family name first; 89% of checkouts split it ([Baymard](https://baymard.com/research-articles/checkout-flow-average-form-fields), [W3C](https://www.w3.org/International/questions/qa-personal-names))
10. **Not colour alone** (Cost 4, Miss 3; Feedback): red and green dots read the same to about one man in twelve; many status lists and charts rely on colour alone. [WCAG 1.4.1](https://www.w3.org/WAI/WCAG21/Understanding/use-of-color.html)
11. **Forgiving inputs** (Cost 4, Miss 3; Intent): a phone or card number rejected for its spaces stops people at the last step of a form; many forms still reject them.
12. **Hoverable popovers** (Cost 4, Miss 3; Intent): a hover card that closes on the way to its own button cannot be used at all; many hover cards close when the pointer leaves the trigger. [WCAG 1.4.13](https://www.w3.org/WAI/WCAG21/Understanding/content-on-hover-or-focus.html)
13. **Steady caret** (Cost 3, Miss 4; Intent): a caret that jumps to the end after each reformat sends the next digits to the wrong place; most masking libraries have had the bug. [ngx-mask](https://www.github.com/JsDaddy/ngx-mask/issues/1344), [imask](https://www.github.com/uNmAnNeR/imaskjs/issues/916)
14. **Editable suggestions** (Cost 3, Miss 4; Intent): refining a search from a suggestion means typing it out again when arrowing leaves the field alone; missing on 58% of tested shops ([Baymard](https://baymard.com/research-articles/copy-search-suggestion-to-search-field))
15. **Safe triangle** (Cost 3, Miss 4; Intent): a submenu that closes on a diagonal move is hit on every trip through a nested menu; operating systems do this, many web menus do not.
16. **Scroll-safe numbers** (Cost 3, Miss 4; Intent): scrolling past a focused number field changes its value unnoticed; most `type="number"` fields still do it. [GOV.UK](https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/), [Carbon #11982](https://github.com/carbon-design-system/carbon/issues/11982)
17. **Drag-safe backdrops** (Cost 3, Miss 4; Intent): selecting text in a dialog and letting go on the shade closes it, so the code or address being copied is lost; a backdrop that closes on `click` cannot tell a drag from a click. Reported against [PrimeVue](https://github.com/primefaces/primevue/issues/2597) in 2022 and still open against [Bluesky](https://github.com/bluesky-social/social-app/issues/6096)
18. **Dirty dialog guard** (Cost 3, Miss 4; Intent): a stray Escape or click outside throws away what was typed in a dialog; Radix, Headless UI and MUI close regardless by default.
19. **Literal usernames** (Cost 3, Miss 4; Intent): a phone keyboard that capitalises or corrects a username sends a name that has no account; many sign-in fields leave autocapitalise and autocorrect on. Fixed late in WordPress, reported against Auth0
20. **Skip link** (Cost 3, Miss 4; Input; owner): keyboard users tab through the whole header and menu on every page before reaching the content; many sites have no "Skip to content". WCAG 2.4.1
21. **Room for errors** (Cost 3, Miss 4; Layout): an error shown as you leave a field grows the form and pushes Save from under the click, so the click is lost; many forms show the message on blur without keeping its room. [Vaadin #5267](https://github.com/vaadin/flow-components/issues/5267)
22. **Back closes previews** (Cost 3, Miss 4; Intent): Back on a full-screen photo leaves the album instead of closing the photo; 37% of shops did not close overlays on Back in 2020 ([Baymard](https://baymard.com/research-articles/back-button-expectations))
23. **Two-step Backspace** (Cost 3, Miss 4; Intent): one Backspace too many in a recipient field removes a recipient unseen; [React-Select](https://react-select.com/props) and MUI remove it at once by default.
24. **Keyboard-aware sheets** (Cost 3, Miss 4; Layout; owner): the phone keyboard covers a bottom sheet's field and its button; most sheets stay pinned to the bottom of the layout.
25. **Slider precision** (Cost 3, Miss 4; Intent): a linear price slider squeezes the prices most people want into a few pixels; 83% of top shops with a slider use a linear scale ([Baymard](https://baymard.com/blog/slider-interfaces))
26. **Accent-free search** (Cost 3, Miss 4; Intent): typing "cafe" finds nothing when the list says "Café", so people without the accent on their keyboard give up; most hand-built filters compare lower-cased text with `includes()`. [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
27. **Scroll edge shadows** (Cost 3, Miss 4; Layout): a row with its scrollbar hidden, cut at an item's edge, looks complete, so what lies past it goes unseen; even strong cues are often missed ([NN/g](https://www.nngroup.com/articles/horizontal-scrolling/))
28. **Natural sorting** (Cost 3, Miss 4; Intent): "Lesson 10" sorts between Lesson 1 and Lesson 2; a plain `sort()` or `localeCompare` reads digits as text. [MDN Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)
29. **Safe file drop** (Cost 3, Miss 4; Intent): a file dropped just outside the drop zone opens over the form and throws away what was typed; most drop zones cancel only drops on themselves. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop)
30. **Message direction** (Cost 3, Miss 4; Layout): Arabic and Hebrew messages on a left-to-right page show their punctuation and numbers at the wrong end; most chat lists leave `dir` unset. [W3C](https://www.w3.org/International/questions/qa-html-dir.en.html)
31. **Undo over confirm** (Cost 3, Miss 3; Intent): people click through confirmations without reading and still lose things; many products still put a dialog before every delete.
32. **Patient validation** (Cost 3, Miss 3; Intent): errors shouting at people while they type are met in almost every form; many forms validate on every key press.
33. **Scroll memory** (Cost 3, Miss 3; Intent): losing your place in a long list is a regular frustration; many single-page apps reset the scroll on Back.
34. **Enabled submit** (Cost 3, Miss 3; Feedback): a greyed-out button that does not say why can leave people stuck; the pattern is common.
35. **Thumb reach** (Cost 3, Miss 3; Layout): a main action at the top of a phone screen means shifting the grip for every press; many apps still put it in the top bar. In 1,333 observations of people using a phone, 49% held it in one hand, and a third of those used the left thumb ([Steven Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php))
36. **Skeleton screens** (Cost 3, Miss 3; Layout): content that jumps as it loads leads to misclicks; most good products now hold the layout.
37. **Edit in place** (Cost 3, Miss 3; Intent): fixing one answer on a review screen sends people back through every step; 68% of order reviews do ([Baymard](https://baymard.com/checkout-usability/benchmark/step-type/order-review))
38. **One-time codes** (Cost 3, Miss 3; Intent): a code that will not paste or autofill means retyping it, sometimes after it expires; many six-box fields are six separate inputs.
39. **Still carousels** (Cost 3, Miss 3; Intent): text that slides away before it is read is a regular annoyance and a barrier for slow readers; many hero carousels still run on a timer.
40. **Soft limits** (Cost 3, Miss 3; Feedback): a field that cuts a paste at its limit loses the end without a word; many forms use a bare `maxlength`. [GOV.UK character count](https://design-system.service.gov.uk/components/character-count/)
41. **Type to select** (Cost 3, Miss 3; Intent): a custom select that ignores typing makes people arrow through a long list; many hand-built listboxes leave typeahead out. [APG listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
42. **Busy buttons** (Cost 4, Miss 2; Intent): a second press can pay twice or post twice; most good products already guard against it.
43. **Delayed spinners** (Cost 2, Miss 4; Feedback): a spinner flashing for a moment makes a fast action feel slow; most spinners appear at once.
44. **Interruptible motion** (Cost 2, Miss 4; Intent): a panel that finishes its run before reversing feels sluggish; most web animation cannot be reversed from its current speed, even in good products.
45. **Tooltip warmup** (Cost 2, Miss 4; Intent): waiting again for every neighbouring tooltip is small friction; many tooltip libraries leave grouping out or off.
46. **Drag dead zone** (Cost 3, Miss 2; Intent): a click that turns into a small drag can move something by accident; most drag libraries have a threshold, though some need it switched on.
47. **Optimistic updates** (Cost 2, Miss 3; Feedback): waiting on the server for a like or a tick feels slow; most good products already update at once.
48. **Latest results** (Cost 2, Miss 3; Intent): stale results show only on a slow connection, but then they mislead; many hand-built search boxes do not cancel old requests.
49. **Anchored motion** (Cost 1, Miss 3; Feedback): a menu that appears from nowhere is barely noticed; many menus simply fade in.

## Candidates

One queue, in the order to build. Every entry passed all four tests with Opus 5.5, Gemini 4 Neon and Astra 6.3 (2026-12-20), each voting on its own and then answering the others' reasons where they split, or is the owner's call ("owner"). Scores are Cost·Miss, the middle of the three models' scores. Reach is how many apps have that kind of screen, from 1 (one kind of app) to 3 (most), and breaks ties.

1. **Weighted ratings** (3·4; Missing feature; reach 1): sorting by rating counts how many people rated. 64% ignore it ([Baymard](https://baymard.com/research-articles/sort-by-customer-ratings))
2. **Unit prices** (3·4; Words; reach 1): pack sizes show a price per 100 ml. 81% omit it ([Baymard](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux))
3. **Arrival dates** (3·4; Words; reach 1): delivery options say the day the order arrives. 48% give only a speed ([Baymard](https://baymard.com/research/checkout-usability))
4. **Layered Escape** (3·3; Intent; reach 3): Escape closes only the top layer, such as a menu inside a dialog. Newer libraries handle it; reported in [Headless UI #2876](https://www.github.com/tailwindlabs/headlessui/issues/2876) and others
5. **Specific errors** (3·3; Words; reach 3): an error names the fault and the fix, such as "Enter a date in the past", not "Invalid input". 98% of sites lack them ([Baymard](https://baymard.com/research-articles/adaptive-validation-error-messages), [GOV.UK error message](https://design-system.service.gov.uk/components/error-message/))
6. **Matching keyboards** (3·3; Touch; reach 3): a number field brings up the number keypad. 61% of mobile sites get at least one field wrong ([Baymard](https://baymard.com/blog/ux-statistics)). Forgiving inputs and One-time codes set it, but only in their notes.
7. **State in the address** (3·3; Missing feature; reach 3): filters, sort and tab live in the URL, so Reload and a shared link keep them. [MDN URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)
8. **Sign-in return** (3·3; Intent; reach 3): signing in returns you to the action that asked for it. 34% do not ([Baymard](https://baymard.com/research-articles/account-sign-in-flows))
9. **Reveal password** (3·3; Missing feature; reach 3): a Show button reveals the typed password for a correction. 41 of 66 sampled login forms had none ([study](https://faculty.cc.gatech.edu/~frankli/papers/PasswordMasking_CCS24.pdf))
10. **Labelled icons** (3·3; Words; reach 3): toolbar icons carry words. Contested. [NN/g](https://www.nngroup.com/articles/icon-usability/)
11. **Wrap long strings** (3·3; Layout; reach 3): a long link breaks inside its bubble instead of pushing past it. [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap)
12. **Instant cached views** (3·3; Speed; reach 3): going back to a list shows it at once and refreshes it quietly. [web.dev](https://web.dev/articles/stale-while-revalidate)
13. **Follow new messages** (3·3; Intent; reach 2): a chat or log follows new lines only while you are at the bottom, and offers "Jump to latest" otherwise. [use-stick-to-bottom](https://github.com/stackblitz-labs/use-stick-to-bottom)
14. **Axis locking** (3·3; Intent; reach 2): once a drag is clearly vertical, a swipeable row stops moving sideways. [@use-gesture](https://use-gesture.netlify.app/docs/options/) needs it switched on
15. **Passive map scroll** (3·3; Intent; reach 2): scrolling the page passes over an embedded map unless you hold Ctrl or click into it. [Leaflet](https://leafletjs.com/reference.html) and Mapbox capture the wheel by default
16. **Edge scrolling** (3·3; Intent; reach 2): a list scrolls when a dragged item nears its edge. Atlassian ships it as an optional package
17. **Helpful no results** (3·3; Words; reach 2): an empty search offers a spelling fix or the filter to remove. [Baymard](https://baymard.com/research-articles/no-results-page), [NN/g](https://www.nngroup.com/articles/search-no-results-serp/)
18. **Steady viewport height** (3·3; Layout; reach 2): a full-height screen uses `svh` or `dvh`, so its bottom button is not under the phone browser's toolbar. [web.dev](https://web.dev/blog/viewport-units)
19. **Named time zones** (3·3; Words; reach 2): an event time shows in the viewer's zone, with the zone named. [W3C](https://www.w3.org/TR/timezone/)
20. **Clean pasted text** (3·3; Missing feature; reach 2): text pasted from a web page keeps bold and links but drops its fonts and highlights. [ProseMirror](https://prosemirror.net/docs/ref/)
21. **Frozen first column** (3·3; Layout; reach 2): row names stay put while a wide table scrolls sideways. [NN/g](https://www.nngroup.com/articles/data-tables/)
22. **Applied filters** (3·3; Layout; reach 2): active filters stay above the results, each one removable. 28% show no overview ([Baymard](https://baymard.com/research-articles/how-to-design-applied-filters))
23. **Paste to attach** (3·3; Missing feature; reach 2): a pasted screenshot attaches to the message. [MDN paste](https://developer.mozilla.org/en-US/docs/Web/API/Element/paste_event)
24. **Remembered volume** (3·3; Sound; reach 1): the next clip plays at the volume you chose, not at full. [MDN volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume)
25. **Visible sizes** (3·3; Layout; reach 1): every size and whether it is in stock shows without opening a dropdown. 57% hide them ([Baymard](https://baymard.com/research-articles/current-state-ecommerce-product-page-ux))
26. **Selectable cards** (2·4; Intent; reach 3): dragging across a clickable card's text selects it instead of opening the card. [Inclusive Components](https://inclusive-components.design/cards/)
27. **Matched fallback fonts** (2·4; Speed; reach 3): the stand-in font is sized like the web font, so text does not jump when it arrives. [Chrome](https://developer.chrome.com/blog/font-fallbacks)
28. **Delayed list removal** (2·4; Feedback; reach 2): a ticked item stays in a filtered list for a moment, showing the change took, instead of vanishing and pulling the next row under the pointer. Judgement.
29. **Middle truncation** (2·4; Polish; reach 2): long file names are cut in the middle, so `…-v1.pdf` and `…-v2.pdf` stay apart. CSS has no way to do it ([CSSWG #3937](https://github.com/w3c/csswg-drafts/issues/3937))
30. **Resting pointer** (2·4; Intent; reach 2): a menu that opens under a still pointer highlights nothing until the pointer moves. [Wikimedia Codex T330665](https://phabricator.wikimedia.org/T330665). The deck uses this itself.
31. **Flick to dismiss** (2·4; Intent; reach 2): a quick flick closes a sheet even over a short distance. [Vaul](https://emilkowal.ski/ui/building-a-drawer-component)
32. **Steady accordions** (2·4; Layout; reach 2): when a long section above closes, the header just clicked stays under the pointer. Judgement, not checked.
33. **Shift-click ranges** (2·4; Missing feature; reach 2; owner): Shift-click selects every row since the last click.
34. **Roving focus** (2·4; Missing feature; reach 2): a toolbar is one Tab stop, with the arrow keys inside it.
35. **Whole characters** (2·4; Polish; reach 2): a counter counts 👩‍💻 as one. [Unicode UAX 29](https://www.unicode.org/reports/tr29/)
36. **Keep the extension** (2·4; Intent; reach 1): renaming a file selects the name but not `.png`. [GNOME Files](https://help.gnome.org/gnome-help/files-rename.html)
37. **Context replay** (2·4; Sound; reach 1): speech resumes a few seconds back after a long pause. [Pocket Casts](https://support.pocketcasts.com/knowledge-base/general-settings/)
38. **Specific button words** (3·2; Words; reach 3; owner): a button says "Delete 3 files", not "OK".
39. **Lasting labels** (3·2; Words; reach 3): a field's label and format hint stay outside it, instead of a placeholder that goes at the first key. [NN/g](https://www.nngroup.com/articles/form-design-placeholders/)
40. **Typing-safe shortcuts** (3·2; Intent; reach 2): single-key shortcuts never fire while typing in a field. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts)
41. **Contained scroll** (2·3; Intent; reach 3): scrolling past the end of a menu or drawer does not scroll the page behind it. [Chrome](https://developer.chrome.com/blog/overscroll-behavior)
42. **No click-through** (2·3; Intent; reach 3): the click that closes a menu does not also press what is underneath. Fit: some teams prefer click-through, so it is contested.
43. **Steady scrollbar** (2·3; Layout; reach 3; owner): opening a dialog does not shift the page sideways.
44. **No focus zoom** (2·3; Touch; reach 3; owner): iOS does not zoom the page when a field is focused.
45. **Prefetch on intent** (2·3; Speed; reach 3; owner): a link starts loading while the pointer rests on it, so the page opens at once.
46. **Steady digits** (2·3; Polish; reach 3; owner): changing numbers use equal-width digits, so a timer or a price does not jitter.
47. **No sticky hover** (2·3; Touch; reach 3): a tapped button does not stay lit on a phone. Tailwind changed its default in v4 ([Tailwind](https://tailwindcss.com/docs/upgrade-guide), [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/hover))
48. **Unambiguous dates** (2·3; Words; reach 3): "2 March 2026", not "02/03/26". [GOV.UK style](https://www.gov.uk/guidance/style-guide/a-to-z-of-gov-uk-style)
49. **Growing text areas** (2·3; Layout; reach 3): a text area grows with its text.
50. **Early uploads** (2·3; Speed; reach 2): a file starts uploading when it is picked. [Uppy](https://uppy.io/docs/uppy/) waits by default
51. **Calm frequent actions** (2·3; Motion; reach 2): a menu opened hundreds of times a day appears without animation. Contested. [Emil Kowalski](https://emilkowal.ski/ui/you-dont-need-animations)
52. **Right-aligned numbers** (2·3; Polish; reach 2): number columns line up by place value. [GOV.UK table](https://design-system.service.gov.uk/components/table/)
53. **Quiet double-clicks** (2·3; Polish; reach 2): pressing + fast does not select the number beside it. [MDN user-select](https://developer.mozilla.org/en-US/docs/Web/CSS/user-select)
54. **Enter key hints** (1·4; Touch; reach 3): the phone keyboard's Enter says Search, Next or Send. [MDN enterkeyhint](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/enterkeyhint)
55. **Concentric corners** (1·4; Polish; reach 3; owner): a rounded box inside a rounded box has a smaller radius, so the gap stays even.
56. **Optical alignment** (1·4; Polish; reach 3; owner): an icon or a play triangle is nudged to look centred, not just measure centred.
57. **Curly quotes** (1·4; Polish; reach 3): ’ “ ” and —, not ' " and --. [Practical Typography](https://practicaltypography.com/straight-and-curly-quotes.html)
58. **Ellipsis means more** (1·4; Words; reach 2): "Export…" opens a dialog, "Delete" acts at once. [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/menus)
59. **Balanced headings** (1·3; Polish; reach 3; owner): a two-line heading splits evenly instead of leaving one word on its own.

## Left out

These did not pass. "Owner" marks the owner's call; the rest failed at least one of the three models under the current tests, and the reason names who failed it. They show where the line is: match new candidates against them.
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

The deck is written for the people and agents who build screens, so that they get these details right the first time, without being told. A detail becomes a card when it passes seven tests.

1. **You get it at a glance.** Side by side, Without and With look or feel different on screen, and anyone can tell why, whether or not the problem is one they have themselves. In a list where red and green dots look the same, everyone sees what is wrong. A difference that shows only once you work the page from the keyboard is not enough. A stand-in is fine where the screen cannot show it alone: a drawn hand for reach on a phone, a shown keyboard, a sound. A difference that lives only in the code, only in a screen reader, or only after a setting changes is not enough.
2. **Builders miss it unless told.** Ask for the screen in plain words, without naming the detail, and a capable developer or agent would usually leave it out or get it wrong. A detail fails when the browser gives it for free, such as a focus ring or a label that ticks its checkbox, or when anyone would build it anyway, such as a date field you can type in.
3. **It makes a real difference.** People feel it: a slip avoided, work kept, less waiting, less hunting, or an app that answers the hand and feels alive. A difference only developers would notice is not enough.
4. **It fits in a card.** One screen and one person, with nothing to change behind the screen and no long setup.
5. **It is in the interface, not the content.** Both cards hold the same information. What differs is how the screen reads input, responds, moves or is laid out. Which facts a product shows and how it words them are decisions about the product, such as a price per 100 ml or the text of an error. A feature counts only when it makes something people already try work, such as dropping a file just beside its box, and not when it adds a control of its own.
6. **The idea travels.** The card is the idea, and its demo is the best example of it. It shows one control, but what it teaches holds for others: a change of colour needs a second sign wherever it appears. A detail that only a shop, only a chat or only a drag list needs is not enough.
7. **You would build the With version.** It is a design to copy as it stands, not a repair to one that was a poor choice to begin with.

A detail that is right and often missed, but does not make a card, is still a rule in the <a href="#agents" data-section>skill for agents</a>.

Good products having a detail counts for it, not against it: that is part of what makes them good. Any kind of detail can pass: how input is read, feedback, layout, polish, motion, speed, touch or sound. A detail that teams disagree on can pass too, with the disagreement in its notes.

### Intent

The same input could mean two things, and the app acts on the one the person meant.

[Safe triangle](/details/safe-triangle) is the model. On its way to a submenu, the pointer crosses other items in the menu. Taken literally, that means "open this item instead". Taken as intended, it means "I am passing through". The app watches the direction the pointer is heading and keeps the submenu open.

More of the same: in [Drag dead zone](/details/drag-dead-zone), three pixels of movement is a shaky click, not a drag. In [Patient validation](/details/patient-validation), a half-typed email address is unfinished, not wrong.

### Feedback

The app shows what it is doing, honestly and at the moment it helps.

[Delayed spinners](/details/delayed-spinners) is the model. A spinner that flashes for a tenth of a second says nothing except that something flickered, so it waits before it appears, and once it appears it stays long enough to read. [Skeleton screens](/details/skeleton-screens) and [Optimistic updates](/details/optimistic-updates) work the same side of the gap.

### Layout

Controls sit where hands and eyes can reach them, and stay there.

[Thumb reach](/details/thumb-reach) is the model. Most people hold a phone in one hand at least some of the time, and the thumb of that hand reaches the bottom of the screen easily and the top only with a shift of grip. A main action at the bottom is one press; the same action at the top is a shuffle of the phone first, every time.

### Motion

Things move because someone did something, and what is still there does not vanish and come back.

[Anchored motion](/details/anchored-motion) is the model. A menu grows out of the button that opened it, so the motion says where it came from and where it will go. The rest follows from three rules. Motion answers an action, and is never decoration. The same thing moves to its new place, while different content may simply replace what was there. And it fades with repetition: full the first time, quicker after that, then gone, the way [Tooltip warmup](/details/tooltip-warmup) waits only once. How lively it is depends on the app. A bank stays calm where a game can bounce.

### Input

Every action works from a mouse, a touch screen and a keyboard alike.

[Actions without hover](/details/actions-without-hover) is the model. Row buttons that appear only under a mouse never appear on a touch screen, and a keyboard lands on them unseen. Shown on focus as well, and kept in view where nothing can hover, the same buttons work for everyone.

### The floor

Some practices make an app usable by everyone: focus you can see, real buttons, links and labels, a way to move things without dragging, less motion when someone asks for it. Every card assumes them, and the <a href="#agents" data-section>skill for agents</a> lists them as a checklist. One of them can still get a card of its own when it passes the tests.

### Which details come first

Among the details that pass, two questions decide which become cards first. How much worse is the experience without it? And how often would a builder miss it unless told? A detail that hurts a lot and is usually missed comes first. Between two that tie, the one whose kind of screen more apps have comes first.

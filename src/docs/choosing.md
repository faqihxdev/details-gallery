Not every good practice becomes a card. A detail becomes a card when it passes four tests.

1. **You can see it.** Side by side, Without and With look or feel different on screen. A stand-in is fine where the screen cannot show it alone: a drawn hand for reach on a phone, a shown keyboard, a sound. A difference that lives only in the code, or only in a screen reader, is not enough.
2. **It is not obvious.** Someone building the screen would not think of it unprompted. "Let people type the date" is too obvious to need a card.
3. **Good products miss it.** If nearly every app already gets it right, often for free from the browser, a card teaches nothing.
4. **It fits in a card.** One screen and one person, with no server and no long setup.

Any kind of detail can pass: how input is read, what the app shows, layout, polish, words, speed, touch or sound. A detail that teams disagree on can pass too, with the disagreement in its notes.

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

### The floor

Some practices make an app usable by everyone: focus you can see, real buttons, links and labels, a way to move things without dragging, less motion when someone asks for it. Every card assumes them, and the [skill for agents](#agents) lists them as a checklist. One of them can still get a card of its own when it passes the four tests.

### Which details come first

Among the details that pass, two questions decide which become cards first. How much worse is the experience without it? And how often do good products ship without it? A detail that hurts a lot and is often missed comes first.

Not every good practice becomes a card. A detail becomes a card when it closes a gap between what a person means and what the app does, and it does that in one of two ways.

### Intent

The same input could mean two things, and the app acts on the one the person meant.

[Safe triangle](/details/safe-triangle) is the model. On its way to a submenu, the pointer crosses other items in the menu. Taken literally, that means "open this item instead". Taken as intended, it means "I am passing through". The app watches the direction the pointer is heading and keeps the submenu open.

More of the same: in [Drag dead zone](/details/drag-dead-zone), three pixels of movement is a shaky click, not a drag. In [Patient validation](/details/patient-validation), a half-typed email address is unfinished, not wrong.

### Feedback

The app shows what it is doing, honestly and at the moment it helps.

[Delayed spinners](/details/delayed-spinners) is the model. A spinner that flashes for a tenth of a second says nothing except that something flickered, so it waits before it appears, and once it appears it stays long enough to read. [Skeleton screens](/details/skeleton-screens) and [Optimistic updates](/details/optimistic-updates) work the same side of the gap.

### What is not a card

Some practices matter just as much but neither read intent nor give feedback. They make an app usable by everyone: focus you can see, real buttons, links and labels, a way to move things without dragging, less motion when someone asks for it. They are the floor rather than details, and every card assumes them. The [skill for agents](#agents) lists them as a checklist.

### Which details come first

Among the details that pass, two questions decide which become cards first. How much worse is the experience without it? And how often do good products ship without it? A detail that hurts a lot and is often missed comes first.

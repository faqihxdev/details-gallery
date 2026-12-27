/** Holds 'off' once the visitor has stopped a demo that started by itself. */
const KEY = 'dg-demo-auto';

/** Its switch is there only once it is off, and until the page changes. */
export const autoplay = $state<{ is: 'on' | 'off' | null }>({ is: null });

/** Called as a card's page opens. */
export function readAutoplay(): void {
  try {
    autoplay.is = localStorage.getItem(KEY) === 'off' ? 'off' : null;
  } catch {
    // Without storage the choice lasts as long as the scripts do.
    autoplay.is = autoplay.is === 'off' ? 'off' : null;
  }
}

export function setAutoplay(to: 'on' | 'off'): void {
  autoplay.is = to;
  try {
    if (to === 'off') localStorage.setItem(KEY, 'off');
    else localStorage.removeItem(KEY);
  } catch {
    // It still holds until the page is reloaded.
  }
}

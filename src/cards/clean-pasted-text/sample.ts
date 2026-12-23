const PAGE = "font: 14px/1.45 'Courier New', monospace; color: #5b4636; background-color: #fff1cf";
const TITLE = 'font: 700 24px/1.25 Georgia, serif; color: #8a3b12';

/** A piece of a recipe page, as a browser puts it on the clipboard. */
const recipe = (link: string) =>
  `<div style="${PAGE}"><h3 style="${TITLE}">Lemon pasta</h3><p>Ready in <strong>20 minutes</strong>. Here is the ${link}.</p><ul><li>400 g spaghetti</li><li>2 lemons</li><li>80 g parmesan</li></ul></div>`;

export const RECIPE_HTML = recipe('<a href="https://recipes.example/lemon-pasta" style="color: #b3261e">full recipe</a>');

/** The same piece for the tray, where the link is only drawn, as it leads nowhere. */
export const RECIPE_SHOWN = recipe('<span style="color: #b3261e; text-decoration: underline">full recipe</span>');

export const RECIPE_TEXT = 'Lemon pasta\nReady in 20 minutes. Here is the full recipe.\n400 g spaghetti\n2 lemons\n80 g parmesan';

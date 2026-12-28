/** Toggles `is-above` and `is-below` on a scrollable element so `.ui-scroll` fades only clipped edges.
 *  Pass what it shows when that can change without an input. */
export const scrollFade = (node: HTMLElement, _shown?: unknown) => {
  const update = () => {
    const above = node.scrollTop > 1;
    const below = node.scrollTop + node.clientHeight < node.scrollHeight - 1;
    node.classList.toggle('is-above', above);
    node.classList.toggle('is-below', below);
  };

  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  };

  const resize = new ResizeObserver(schedule);
  const observe = () => {
    resize.disconnect();
    resize.observe(node);
    for (const child of node.children) resize.observe(child);
  };

  const mutations = new MutationObserver(() => {
    observe();
    schedule();
  });

  node.addEventListener('scroll', update, { passive: true });
  node.addEventListener('input', schedule, { passive: true });
  observe();
  mutations.observe(node, { childList: true, subtree: true, characterData: true });
  update();

  return {
    update() {
      schedule();
    },
    destroy() {
      cancelAnimationFrame(frame);
      node.removeEventListener('scroll', update);
      node.removeEventListener('input', schedule);
      resize.disconnect();
      mutations.disconnect();
    },
  };
};

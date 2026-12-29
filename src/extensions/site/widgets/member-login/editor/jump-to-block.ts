export const jumpToBlock = (arrow: HTMLButtonElement, blockId: string) => {
  const workspace = arrow.closest('section[aria-label="Editorial workspace"]');
  const target = Array.from(workspace?.querySelectorAll<HTMLElement>("[data-editor-block-id]") ?? [])
    .find((element) => element.dataset.editorBlockId === blockId);
  if (!target) return;
  const arrowRect = arrow.getBoundingClientRect();
  const arrowCenterY = arrowRect.top + arrowRect.height / 2;
  const targetRect = target.getBoundingClientRect();
  const delta = targetRect.top + targetRect.height / 2 - arrowCenterY;
  let parent = target.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const overflow = getComputedStyle(parent).overflowY;
    if (/(auto|scroll)/.test(overflow) && parent.scrollHeight > parent.clientHeight) {
      const top = Math.max(0, Math.min(parent.scrollHeight - parent.clientHeight, parent.scrollTop + delta));
      parent.scrollTo({ top, behavior: "smooth" });
      target.animate([{ boxShadow: "0 0 0 3px #60a5fa" }, { boxShadow: "0 0 0 0 transparent" }], { duration: 1500 });
      return;
    }
    parent = parent.parentElement;
  }
  const top = Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, window.scrollY + delta));
  window.scrollTo({ top, behavior: "smooth" });
  target.animate([{ boxShadow: "0 0 0 3px #60a5fa" }, { boxShadow: "0 0 0 0 transparent" }], { duration: 1500 });
};

export function createLetterController({ letter, brief, seal, closeButton, onToggle }) {
  let paperAnimation = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function resetAnimationState() {
    paperAnimation = null;
    letter.classList.remove("is-animating");
    letter.style.removeProperty("--fold-height");
  }

  function cancelAnimation() {
    if (paperAnimation) {
      paperAnimation.onfinish = null;
      paperAnimation.cancel();
    }
    resetAnimationState();
  }

  function measurePaper() {
    const style = getComputedStyle(letter);
    return { width: parseFloat(style.width), height: parseFloat(style.height) };
  }

  function setOpen(open, animate = true) {
    const changed = letter.classList.contains("is-open") !== open;
    const from = changed ? measurePaper() : null;
    const foldHeight = letter.style.getPropertyValue("--fold-height");

    cancelAnimation();
    if (open) letter.classList.remove("is-changing-day");
    letter.classList.toggle("is-open", open);
    brief.inert = !open;
    brief.setAttribute("aria-hidden", String(!open));
    seal.setAttribute("aria-expanded", String(open));
    seal.disabled = open;
    closeButton.disabled = !open;

    if (changed) onToggle(open, animate);
    if (!changed || !animate || reducedMotion.matches) return;

    letter.classList.add("is-animating");
    const to = measurePaper();
    letter.style.setProperty("--fold-height", open
      ? foldHeight || `${from.height / 2}px`
      : `${to.height / 2}px`);

    // Measure the natural paper size before animating, without scaling its text.
    const animation = letter.animate([
      { width: `${from.width}px`, height: `${from.height}px` },
      { width: `${to.width}px`, height: `${to.height}px` },
    ], {
      duration: 950,
      delay: open ? 120 : 0,
      easing: "cubic-bezier(.45, 0, .2, 1)",
      fill: "backwards",
    });

    paperAnimation = animation;
    animation.onfinish = () => {
      if (paperAnimation === animation) resetAnimationState();
    };
  }

  window.addEventListener("resize", cancelAnimation);
  reducedMotion.addEventListener("change", cancelAnimation);

  return { setOpen };
}

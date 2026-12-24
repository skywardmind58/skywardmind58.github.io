/** Pointer-tracked 3D tilt + spotlight for [data-tilt] cards. */
const MAX = 7; // degrees
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card) => {
  let raf = 0;
  let rect: DOMRect | null = null;

  const move = (e: PointerEvent) => {
    rect ??= card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
      if (fine && !reduced) {
        card.style.setProperty('--ry', `${(x - 0.5) * MAX * 2}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * MAX * 2}deg`);
      }
    });
  };

  card.addEventListener('pointerenter', () => {
    rect = card.getBoundingClientRect();
    card.classList.add('is-tilting');
  });
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerleave', () => {
    cancelAnimationFrame(raf);
    rect = null;
    card.classList.remove('is-tilting');
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  });
});

export {};

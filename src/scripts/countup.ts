/** Animates [data-count] numbers from 0 to their target when they scroll into view. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

const run = (el: HTMLElement) => {
  const target = Number(el.dataset.count);
  if (reduced || !Number.isFinite(target)) {
    el.textContent = String(target);
    return;
  }
  const dur = 1400;
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = Math.min((now - t0) / dur, 1);
    el.textContent = String(Math.round(target * ease(p)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      run(e.target as HTMLElement);
      io.unobserve(e.target);
    }
  },
  { threshold: 0.6 },
);
document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => io.observe(el));

export {};

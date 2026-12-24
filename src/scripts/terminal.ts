type Line = { cmd: true; text: string } | { cmd: false; html: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Plays the scripted session in a loop while visible; static transcript under reduced motion. */
export function runTerminal(body: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lines = JSON.parse(body.dataset.lines!) as Line[];
  let visible = false;
  let playing = false;
  let wake: (() => void) | null = null;
  const waitVisible = () => (visible ? Promise.resolve() : new Promise<void>((r) => (wake = r)));

  const caret = () => {
    const c = document.createElement('span');
    c.className = 't-caret';
    return c;
  };

  const play = async () => {
    playing = true;
    for (;;) {
      body.innerHTML = '';
      for (const line of lines) {
        await waitVisible();
        const ln = document.createElement('div');
        ln.className = 'ln';
        body.appendChild(ln);
        if (line.cmd) {
          ln.innerHTML = '<span class="t-prompt">❯</span> <span class="t-cmd"></span>';
          const cmd = ln.querySelector('.t-cmd')!;
          const c = caret();
          ln.appendChild(c);
          await sleep(500);
          for (const ch of line.text) {
            cmd.textContent += ch;
            await sleep(28 + Math.random() * 45);
          }
          await sleep(350);
          c.remove();
        } else {
          ln.innerHTML = line.html;
          await sleep(170 + Math.random() * 240);
        }
        body.scrollTop = body.scrollHeight;
      }
      const end = document.createElement('div');
      end.className = 'ln';
      end.innerHTML = '<span class="t-prompt">❯</span> ';
      end.appendChild(caret());
      body.appendChild(end);
      await sleep(4200);
    }
  };

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
      wake?.();
      wake = null;
      if (!playing) play();
    }
  }).observe(body);
}

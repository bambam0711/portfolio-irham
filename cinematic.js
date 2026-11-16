/* Early, independent bootstrap: the underlying page continues rendering. */
(() => {
  const root = document.documentElement;
  const key = 'portfolio:intro:2026';
  try { if (sessionStorage.getItem(key)) return; } catch (_) { /* Storage may be disabled. */ }
  root.classList.add('intro-running');
  const safety = setTimeout(() => root.classList.remove('intro-running'), 4500);
  document.addEventListener('DOMContentLoaded', () => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = document.createElement('div');
    overlay.className = 'cinematic-intro';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Portfolio introduction');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = '<div class="intro-content"><p class="intro-label">Portfolio — 2026</p><div class="intro-name" aria-label="Idris Naufal."><span><b>Idris</b></span><span><b><em>Naufal.</em></b></span></div><div class="intro-track" aria-hidden="true"><i></i></div><output class="intro-counter" aria-hidden="true">00</output></div><button class="intro-skip" type="button">Skip intro ↗</button>';
    document.body.append(overlay);
    const previousFocus = document.activeElement;
    const siblings = [...document.body.children].filter(el => el !== overlay && !['SCRIPT','STYLE'].includes(el.tagName));
    const states = siblings.map(el => [el, el.inert]);
    states.forEach(([el]) => { el.inert = true; });
    overlay.querySelector('button').focus({preventScroll:true});
    let ending = false, frame, timer;
    function finish() {
      if (ending) return;
      ending = true;
      clearTimeout(safety); clearTimeout(timer); cancelAnimationFrame(frame);
      document.removeEventListener('keydown', skip);
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
      overlay.classList.add('intro-exit');
      root.classList.add('hero-enter');
      setTimeout(() => {
        states.forEach(([el, inert]) => { el.inert = inert; });
        root.classList.remove('intro-running');
        overlay.remove();
        if (previousFocus && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
        else document.querySelector('.nav-logo')?.focus({preventScroll:true});
        setTimeout(() => root.classList.remove('hero-enter'), 1400);
      }, reduced ? 300 : 700);
    }
    function skip(e) {
      if (e.key === 'Tab') { e.preventDefault(); return; }
      e.preventDefault(); finish();
    }
    document.addEventListener('keydown', skip);
    overlay.addEventListener('click', finish);
    const start = performance.now();
    function progress(now) {
      overlay.querySelector('output').textContent = String(Math.min(100, Math.floor((now-start)/22))).padStart(2,'0');
      if (!ending) frame = requestAnimationFrame(progress);
    }
    if (reduced) timer = setTimeout(finish, 0);
    else { frame = requestAnimationFrame(progress); timer = setTimeout(finish, 2400); }
  }, {once:true});
})();

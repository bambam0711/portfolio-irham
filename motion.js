/* ==========================================================================
   bambam.dev — motion layer (GSAP + ScrollTrigger + Lenis)
   Progressive enhancement: main.js owns all content and behaviour. This file
   only animates. If GSAP is missing or the visitor prefers reduced motion, the
   page keeps its final, static state.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const hero = $('#hero');
  const person = $('#heroPerson');
  const personImg = $('.hero-person-img');

  /* Grey silhouette if assets/hero-person.png is missing. */
  const SILHOUETTE = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 941 1160"><g fill="#B3BECA">' +
    '<ellipse cx="470" cy="215" rx="125" ry="150"/>' +
    '<path d="M470 380c-170 0-290 70-310 230l-40 430c-4 45 26 80 70 80h40l20 552h160l40-560h40l40 560h160l20-552h40c44 0 74-35 70-80l-40-430c-20-160-140-230-310-230z"/>' +
    '</g></svg>');
  function usePlaceholder() {
    if (!personImg || personImg.dataset.placeholder) return;
    personImg.dataset.placeholder = '1';
    personImg.src = SILHOUETTE;
    person?.classList.add('is-placeholder');
  }
  if (personImg) {
    personImg.addEventListener('error', usePlaceholder, { once: true });
    if (personImg.complete && personImg.naturalWidth === 0) usePlaceholder();
  }

  /* Count-up numbers: always show the right final value, even without animation. */
  const counters = $$('.count').map((el) => {
    let target = parseFloat(el.dataset.count) || 0;
    if (el.dataset.countFrom) {
      const n = document.querySelectorAll(el.dataset.countFrom).length;
      if (n) target = n;
    }
    const decimals = Number(el.dataset.decimals) || 0;
    const suffix = el.dataset.suffix || '';
    const format = (v) => v.toFixed(decimals) + suffix;
    el.textContent = format(target);
    return { el, target, format };
  });

  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (!hasGSAP || reduce) {
    root.classList.remove('motion');
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Re-assert .motion in case the boot safety net removed it while the CDN was slow.
  root.classList.add('motion', 'gsap-on', 'motion-ready');

  /* ── Lenis smooth scroll, driven by GSAP's ticker ─────────────────── */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    // In-page anchors go through Lenis so they glide instead of jumping.
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || e.defaultPrevented) return;
      const id = link.getAttribute('href');
      if (id.length < 2) return;
      const target = document.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(id === '#hero' ? 0 : target, { offset: id === '#hero' ? 0 : -24 });
    });

    const toTop = $('#scrollTop');
    if (toTop) {
      toTop.onclick = null;
      toTop.addEventListener('click', () => lenis.scrollTo(0));
    }

    // Let modals, the lightbox and the chat window scroll natively.
    ['#modal', '#lightbox', '#chat-window', '#chat-messages'].forEach((s) => $(s)?.setAttribute('data-lenis-prevent', ''));

    // Freeze page scroll while a modal or the lightbox is open.
    const overlays = [$('#modalOverlay'), $('#lightbox')].filter(Boolean);
    const syncLock = () => (overlays.some((o) => o.classList.contains('open')) ? lenis.stop() : lenis.start());
    const lockObserver = new MutationObserver(syncLock);
    overlays.forEach((o) => lockObserver.observe(o, { attributes: true, attributeFilter: ['class'] }));
  }

  /* Runs `fn` once when `el` reaches the viewport, including elements already passed on load. */
  function onceInView(el, fn, start = 'top 88%') {
    let done = false;
    const run = () => { if (!done) { done = true; fn(); } };
    ScrollTrigger.create({ trigger: el, start, once: true, onEnter: run });
    requestAnimationFrame(() => { if (el.getBoundingClientRect().top < innerHeight * 0.88) run(); });
  }

  /* ── HERO: pinned, scrubbed intro ─────────────────────────────────── */
  if (hero && person) {
    const mega = $('.hero-mega', hero);
    const word = $('.hero-mega-word', hero);
    const visual = $('.hero-visual', hero);
    const hint = $('.hero-scroll', hero);
    const nav = $('#navbar');
    const contentItems = $$('.hero-tag, .hero-fullname, .hero-pillars, .hero-builder, .hero-tagline, .hero-btns > a, .hero-stat', hero);

    // Make IRHAM fill ~90% of the viewport width (never taller than the stage).
    const fitMega = () => {
      mega.style.fontSize = '';
      const base = parseFloat(getComputedStyle(mega).fontSize);
      const width = word.offsetWidth || 1;
      const target = innerWidth * (innerWidth < 768 ? 0.92 : 0.9);
      const size = Math.min(base * (target / width), visual.offsetHeight * 0.95 / 0.8);
      mega.style.fontSize = `${size}px`;
    };
    fitMega();

    const mm = gsap.matchMedia();
    mm.add({
      flank: '(min-width: 1024px) and (min-height: 620px)',
      mobile: '(max-width: 767px)',
      any: 'all',
    }, (ctx) => {
      const { flank, mobile } = ctx.conditions;
      const scale = mobile ? 0.8 : flank ? 0.6 : 0.7;

      // Final vertical offset: tuck IRHAM just behind the person's head, below the navbar.
      const lift = () => {
        const stageH = visual.offsetHeight;
        const boxH = mega.offsetHeight * scale;
        const personTop = stageH - person.offsetHeight;
        const navBottom = nav ? nav.offsetTop + nav.offsetHeight : 70;
        // Anton's caps overflow the .8 line box by ~6%, so keep a little extra clearance under the navbar.
        const center = Math.max(personTop + boxH * 0.1, navBottom + 24 + boxH * 0.56);
        return center - stageH / 2;
      };

      gsap.set(mega, { y: 0, scale: 1 });
      gsap.set(person, { y: 0, yPercent: 105 });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: () => `+=${innerHeight * (mobile ? 0.6 : 1)}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      tl.to(hint, { autoAlpha: 0, y: 12, duration: 0.12 }, 0)
        .to(mega, { scale, y: lift, duration: 0.6, ease: 'power1.inOut' }, 0)
        .to(person, { yPercent: 0, duration: 0.6, ease: 'power2.out' }, 0.08);

      if (flank) {
        tl.fromTo(contentItems,
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.24, stagger: 0.035, ease: 'power2.out' },
          0.56);
      } else {
        // Content sits below the stage on smaller screens: reveal it as it scrolls in.
        gsap.set(contentItems, { autoAlpha: 0, y: 24 });
        ScrollTrigger.batch(contentItems, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' }),
        });
      }
    });

    let resizeTimer = 0;
    addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { fitMega(); ScrollTrigger.refresh(); }, 150);
    });
    document.fonts?.ready.then(() => { fitMega(); ScrollTrigger.refresh(); });
    addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

    /* Optional cursor reveal of assets/hero-person-alt.png (desktop, mouse only). */
    const alt = $('.hero-person-alt', person);
    if (alt && finePointer.matches && innerWidth >= 768) {
      const probe = new Image();
      probe.onload = () => {
        alt.src = probe.src;
        alt.hidden = false;
        const s = { x: 0, y: 0, r: 0 };
        const paint = () => { alt.style.clipPath = `circle(${s.r}px at ${s.x}px ${s.y}px)`; };
        const local = (e) => { const r = person.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
        person.addEventListener('pointerenter', (e) => {
          Object.assign(s, local(e));
          gsap.to(s, { r: 60, duration: 0.45, ease: 'power3.out', onUpdate: paint, overwrite: 'auto' });
        });
        person.addEventListener('pointermove', (e) => {
          const p = local(e);
          gsap.to(s, { x: p.x, y: p.y, duration: 0.5, ease: 'power3.out', onUpdate: paint, overwrite: 'auto' });
        });
        person.addEventListener('pointerleave', () => {
          gsap.to(s, { r: 0, duration: 0.4, ease: 'power3.inOut', onUpdate: paint, overwrite: 'auto' });
        });
      };
      probe.src = 'assets/hero-person-alt.png';
    }
  }

  /* ── Section headings: split into words, rise once ────────────────── */
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const outer = document.createElement('span');
            const inner = document.createElement('span');
            outer.className = 'sw';
            inner.className = 'sw-i';
            inner.textContent = part;
            outer.append(inner);
            frag.append(outer);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === Node.ELEMENT_NODE) {
          walk(n);
        }
      });
    };
    walk(el);
    return $$('.sw-i', el);
  }

  const headings = $$('.section-title, .resume-section-heading h2, .evidence-panel h3');
  headings.forEach((h) => {
    const words = splitWords(h);
    if (!words.length) return;
    gsap.set(words, { yPercent: 110 });
    onceInView(h, () => gsap.to(words, { yPercent: 0, duration: 0.9, ease: 'power4.out', stagger: 0.07 }), 'top 90%');
  });

  /* ── Cards: fade + rise 30px with stagger ─────────────────────────── */
  const cardSel = '.about-copy, .info-card, .skill-cat-card, .timeline-item, .result-card, .achieve-card, .evidence-panel, .resume-section-card, .resume-preview-panel, .ccard, .contact-form';
  const cards = $$(cardSel);
  gsap.set(cards, { autoAlpha: 0, y: 30 });
  const showCards = (batch) => {
    const fresh = batch.filter((el) => !el.dataset.shown);
    fresh.forEach((el) => { el.dataset.shown = '1'; });
    if (fresh.length) gsap.to(fresh, { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out', stagger: 0.08, overwrite: 'auto' });
  };
  ScrollTrigger.batch(cards, { start: 'top 90%', once: true, onEnter: showCards });

  // Remaining simple reveals (kickers, intro lines, filters…), skipping card containers and headings.
  const loose = $$('.reveal').filter((el) => !el.matches(cardSel) && !headings.includes(el) && !el.querySelector(`${cardSel}, .pcard, .loading-state`));
  gsap.set(loose, { autoAlpha: 0, y: 24 });
  ScrollTrigger.batch(loose, {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06, overwrite: 'auto' }),
  });

  // Anything already above the fold or scrolled past on load (e.g. restored scroll position).
  requestAnimationFrame(() => {
    const passed = (el) => el.getBoundingClientRect().top < innerHeight * 0.9;
    showCards(cards.filter(passed));
    const early = loose.filter(passed);
    if (early.length) gsap.to(early, { autoAlpha: 1, y: 0, duration: 0.6, overwrite: 'auto' });
  });

  /* ── Count-up numbers ─────────────────────────────────────────────── */
  counters.forEach(({ el, target, format }) => {
    const state = { v: 0 };
    el.textContent = format(0);
    onceInView(el, () => gsap.to(state, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = format(state.v); } }), 'top 92%');
  });

  /* ── Projects: animate renders, filter out/in ───── */
  const bento = $('#bento');
  if (bento) {
    let seen = false;
    const animateIn = () => {
      const items = $$('.cflow, .empty-state', bento);
      if (!items.length) return;
      if (!seen) { gsap.set(items, { autoAlpha: 0, y: 24 }); return; }
      gsap.fromTo(items, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'power3.out', overwrite: true });
    };
    new MutationObserver(animateIn).observe(bento, { childList: true });
    onceInView(bento, () => { seen = true; animateIn(); }, 'top 85%');

    const originalFilter = window.filterProjects;
    if (typeof originalFilter === 'function') {
      window.filterProjects = function (cat, btn) {
        const items = $$('.cflow, .empty-state', bento);
        if (!items.length || !seen) return originalFilter(cat, btn);
        // Move the active pill immediately; swap the cards after they fade out.
        btn?.parentElement?.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
        gsap.to(items, {
          autoAlpha: 0, y: -14, duration: 0.22, stagger: 0.025, ease: 'power1.in', overwrite: true,
          onComplete: () => originalFilter(cat, btn),
        });
      };
    }
  }

  /* ── Contact: subtle magnetic hover ───────────────────────────────── */
  if (finePointer.matches) {
    $$('#contact .form-submit, #contact .ccard').forEach((el) => {
      const strength = el.classList.contains('ccard') ? 0.08 : 0.25;
      const toX = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const toY = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        if (!el.dataset.shown && el.classList.contains('ccard')) return;
        const r = el.getBoundingClientRect();
        toX((e.clientX - (r.left + r.width / 2)) * strength);
        toY((e.clientY - (r.top + r.height / 2)) * strength);
      });
      el.addEventListener('pointerleave', () => { toX(0); toY(0); });
    });
  }

  // Images and async content change layout: keep trigger positions honest.
  const refreshSoon = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200); }; })();
  ['#bento', '#certGallery'].forEach((s) => { const el = $(s); if (el) new MutationObserver(refreshSoon).observe(el, { childList: true }); });
})();

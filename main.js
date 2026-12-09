/* Ascend Eye Clinic · V2 interactions */
(() => {
  const isStatic = location.search.includes('static');
  if (isStatic) document.documentElement.classList.add('static');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || isStatic;
  const noPin = reduce || typeof gsap === 'undefined' || innerWidth <= 1024;
  if (noPin) document.documentElement.classList.add('no-pin');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollTo = (target, opts = {}) => {
    if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4, ...opts });
    else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView({ behavior: 'smooth' });
  };
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2 || !document.querySelector(id)) return;
      e.preventDefault();
      closeMobile();
      scrollTo(id);
    });
  });

  /* ---------- split words ---------- */
  document.querySelectorAll('[data-split]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
  });

  /* ---------- reveals ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const d = parseFloat(el.dataset.delay || 0);
      setTimeout(() => el.classList.add('is-in'), d * 1000);
      io.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-split],[data-reveal],[data-stagger]').forEach(el => io.observe(el));

  /* ---------- header ---------- */
  const header = document.getElementById('header');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const pinned = !document.documentElement.classList.contains('no-pin');
    const solidAt = pinned ? innerHeight * 0.9 : 60;   // stay transparent while the hero is pinned
    header.classList.toggle('is-solid', y > solidAt);
    lastY = y;
    progress.style.transform = `scaleX(${y / (document.documentElement.scrollHeight - innerHeight)})`;
  };
  const progress = document.querySelector('.progress span');
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // active nav link
  const sections = [...document.querySelectorAll('main section[id]')];
  const navLinks = [...document.querySelectorAll('.nav a')];
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  sections.forEach(s => navIO.observe(s));

  /* ---------- mobile nav ---------- */
  const burger = document.querySelector('[data-burger]');
  const mobileNav = document.querySelector('[data-mobile-nav]');
  let mobileOpen = false;
  const closeMobile = () => { mobileOpen = false; burger.setAttribute('aria-expanded', 'false'); mobileNav.classList.remove('is-open'); header.classList.remove('is-solid-forced'); };
  burger.addEventListener('click', () => {
    mobileOpen = !mobileOpen;
    burger.setAttribute('aria-expanded', mobileOpen);
    mobileNav.classList.toggle('is-open', mobileOpen);
    if (mobileOpen) header.classList.remove('is-solid');
  });

  /* ---------- scroll-scrubbed motion (GSAP) ---------- */
  if (hasGsap && !reduce) {
    // hero: video zooms + content drifts up and fades
    // pinned hero: first screen of scroll slides the care card up into view, page itself stays
    if (!noPin) gsap.fromTo('.care', { y: () => innerHeight }, { y: 0, ease: 'none', immediateRender: true, scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: '+=100%', scrub: true, invalidateOnRefresh: true } });
    gsap.to('.hero__video', { scale: 1.15, ease: 'none', scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: 'bottom top', scrub: true } });
    if (!noPin) gsap.to('.hero__content', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: '+=100%', scrub: true } });
    gsap.to('.hero__scroll', { opacity: 0, scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: '+=15%', scrub: true } });
    // generic parallax layers
    document.querySelectorAll('[data-parallax]').forEach(el => {
      const amt = parseFloat(el.dataset.parallax);
      gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // care card slides up over the hero
  }

  /* ---------- hover tilt ---------- */
  if (fine && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(card => {
      let raf;
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { card.style.transform = `perspective(900px) rotateX(${-py * 5}deg) rotateY(${px * 6}deg) translateY(-4px)`; });
      });
      card.addEventListener('pointerleave', () => { card.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1)'; card.style.transform = ''; setTimeout(() => card.style.transition = '', 700); });
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (fine && !reduce && hasGsap) {
    document.querySelectorAll('[data-magnetic]').forEach(btn => {
      const xTo = gsap.quickTo(btn, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(btn, 'y', { duration: .5, ease: 'power3' });
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * .25); yTo((e.clientY - (r.top + r.height / 2)) * .35);
      });
      btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- custom cursor ---------- */
  if (fine && !reduce && hasGsap) {
    const ring = document.querySelector('.cursor__ring'), dot = document.querySelector('.cursor__dot');
    const rx = gsap.quickTo(ring, 'x', { duration: .35, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .35, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: .1 }), dy = gsap.quickTo(dot, 'y', { duration: .1 });
    addEventListener('pointermove', e => { rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); });
    document.querySelectorAll('[data-cursor]').forEach(el => {
      el.addEventListener('pointerenter', () => { ring.textContent = el.dataset.cursor; ring.classList.add('is-label'); });
      el.addEventListener('pointerleave', () => { ring.textContent = ''; ring.classList.remove('is-label'); });
    });
  }

  // photo variant for review: ?doc=b
  if (/[?&]doc=b/.test(location.search)) { const im = document.querySelector('.doctor__bg img'); im.src = im.dataset.altSrc; }

  /* ---------- doctor: credentials tabs ---------- */
  const cred = document.querySelector('[data-cred]'), moreBtn = cred.querySelector('[data-more-toggle]');
  moreBtn.addEventListener('click', () => {
    const open = cred.classList.toggle('is-open');
    moreBtn.setAttribute('aria-expanded', open);
    moreBtn.children[0].hidden = open; moreBtn.children[1].hidden = !open;
    setTimeout(() => ScrollTrigger?.refresh?.(), 850);
  });
  if (location.search.includes('open')) moreBtn.click();
  const credTabs = cred.querySelectorAll('[data-cred-tab]'), credItems = cred.querySelectorAll('.cred__item');
  const pickCred = i => { credTabs.forEach((t, k) => t.classList.toggle('is-on', k === i)); credItems.forEach((it, k) => it.classList.toggle('is-on', k === i)); };
  credTabs.forEach((t, i) => { t.addEventListener('click', () => pickCred(i)); t.addEventListener('pointerenter', () => pickCred(i)); });

  /* ---------- vision accordion + compare sliders ---------- */
  const acc = document.querySelector('[data-accordion]');
  acc.querySelectorAll('.acc__item').forEach(item => {
    const tab = item.querySelector('.acc__tab');
    const open = () => {
      acc.querySelectorAll('.acc__item').forEach(i => {
        const wasOpen = i.classList.contains('is-open');
        i.classList.toggle('is-open', i === item); i.querySelector('.acc__tab').setAttribute('aria-expanded', i === item);
        if (wasOpen && i !== item) { const inp = i.querySelector('[data-compare] input'); if (inp) { inp.value = 50; inp.closest('[data-compare]').style.setProperty('--p', '50%'); } }
      });
      setTimeout(() => ScrollTrigger?.refresh?.(), 1000);
    };
    tab.addEventListener('click', open);
    item.addEventListener('click', () => { if (!item.classList.contains('is-open')) open(); });
    let hoverT;
    if (fine) { item.addEventListener('pointerenter', () => { hoverT = setTimeout(() => { if (!item.classList.contains('is-open')) open(); }, 180); }); item.addEventListener('pointerleave', () => clearTimeout(hoverT)); }
  });
  if (location.search.includes('floaters')) acc.querySelector('[data-key="floaters"] .acc__tab')?.click();
  document.querySelectorAll('[data-compare]').forEach(cmp => {
    const input = cmp.querySelector('input');
    const set = v => cmp.style.setProperty('--p', v + '%');
    input.addEventListener('input', () => set(input.value));
    // pointer drag anywhere (nicer than the range thumb)
    let drag = false;
    const move = e => { const r = cmp.getBoundingClientRect(); const v = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)); input.value = v; set(v); };
    cmp.addEventListener('pointerdown', e => { drag = true; cmp.setPointerCapture(e.pointerId); move(e); });
    cmp.addEventListener('pointermove', e => drag && move(e));
    cmp.addEventListener('pointerup', () => drag = false);
    cmp.addEventListener('pointercancel', () => drag = false);
    set(input.value);
  });

  /* ---------- booking modal ---------- */
  const modal = document.querySelector('[data-modal]'), form = modal.querySelector('[data-form]'), done = modal.querySelector('.modal__done');
  let lastFocus;
  const openModal = () => { lastFocus = document.activeElement; modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); document.body.classList.add('modal-open'); lenis?.stop(); closeMobile(); setTimeout(() => form.querySelector('input')?.focus(), 400); };
  const closeModal = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('modal-open'); lenis?.start(); lastFocus?.focus(); setTimeout(() => { form.hidden = false; done.hidden = true; form.reset(); }, 500); };
  document.querySelectorAll('[data-book]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); openModal(); }));
  modal.querySelectorAll('[data-modal-close]').forEach(b => b.addEventListener('click', closeModal));
  addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });
  modal.querySelectorAll('[data-chips] .chip').forEach(c => c.addEventListener('click', () => { c.parentElement.querySelectorAll('.chip').forEach(x => x.classList.remove('is-on')); c.classList.add('is-on'); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    // No backend yet: swap to the confirmation state. Wire this to email/WhatsApp/CRM later.
    form.hidden = true; done.hidden = false;
  });

  /* ---------- hero video: play only when visible ---------- */
  const vid = document.querySelector('.hero__video');
  if (vid && !reduce) new IntersectionObserver(([en]) => en.isIntersecting ? vid.play().catch(() => {}) : vid.pause()).observe(vid);

  addEventListener('load', () => ScrollTrigger?.refresh?.());
})();

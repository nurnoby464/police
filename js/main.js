/* ==========================================================
   Armed Police Battalion (APBN) — site interactions
   ========================================================== */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } },
  };

  /* ---------- Icons ---------- */
  if (window.lucide) window.lucide.createIcons();

  /* ---------- Footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Hero slider ---------- */
  const hero = $('#hero');
  if (hero) {
    const slides = $$('.hero-slide', hero);
    const dots = $$('.hero-dot', hero);
    const DELAY = 6500;
    let index = 0;
    let timer = null;

    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        $$('a, button', s).forEach((el) => (on ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1')));
      });
      dots.forEach((d, n) => {
        d.classList.toggle('is-active', n === index);
        d.setAttribute('aria-selected', n === index ? 'true' : 'false');
      });
    };
    const start = () => { stop(); timer = setInterval(() => go(index + 1), DELAY); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };

    $$('.hero-arrow', hero).forEach((btn) =>
      btn.addEventListener('click', () => { go(index + Number(btn.dataset.dir)); start(); })
    );
    dots.forEach((d, n) => d.addEventListener('click', () => { go(n); start(); }));

    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', start);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', start);

    hero.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { go(index - 1); }
      if (e.key === 'ArrowRight') { go(index + 1); }
    });

    // touch swipe
    let x0 = null;
    hero.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; stop(); }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
      start();
    });

    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    go(0);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) start();
  }

  /* ---------- Mobile menu ---------- */
  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');
  const setMenuIcon = (open) => {
    menuToggle.innerHTML = `<i data-lucide="${open ? 'x' : 'menu'}" class="h-6 w-6"></i>`;
    if (window.lucide) window.lucide.createIcons();
  };
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const open = mobileMenu.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      setMenuIcon(open);
      if (open) $('#mainNav').scrollIntoView({ block: 'start' });
    });
    $$('.m-item > button', mobileMenu).forEach((btn) =>
      btn.addEventListener('click', () => {
        const item = btn.parentElement;
        const wasOpen = item.classList.contains('is-open');
        $$('.m-item', mobileMenu).forEach((m) => m.classList.remove('is-open'));
        if (!wasOpen) item.classList.add('is-open');
      })
    );
    $$('a', mobileMenu).forEach((a) =>
      a.addEventListener('click', () => {
        mobileMenu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        setMenuIcon(false);
      })
    );
  }

  /* ---------- Search panel ---------- */
  const searchPanel = $('#searchPanel');
  const searchInput = $('#searchInput');
  const openSearch = () => {
    searchPanel.classList.add('is-open');
    searchPanel.setAttribute('aria-hidden', 'false');
    setTimeout(() => searchInput.focus(), 50);
  };
  const closeSearch = () => {
    searchPanel.classList.remove('is-open');
    searchPanel.setAttribute('aria-hidden', 'true');
  };
  $$('.search-open').forEach((b) =>
    b.addEventListener('click', () => (searchPanel.classList.contains('is-open') ? closeSearch() : openSearch()))
  );
  $('#searchClose').addEventListener('click', closeSearch);

  /* ---------- Accessibility menu ---------- */
  const a11yToggle = $('#a11yToggle');
  const a11yMenu = $('#a11yMenu');
  const root = document.documentElement;
  const closeA11y = () => { a11yMenu.classList.remove('is-open'); a11yToggle.setAttribute('aria-expanded', 'false'); };

  a11yToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = a11yMenu.classList.toggle('is-open');
    a11yToggle.setAttribute('aria-expanded', String(open));
  });
  a11yMenu.addEventListener('click', (e) => e.stopPropagation());

  // text size: 4 steps down/up from 100%
  let fontStep = Number(store.get('apbn-font', 0)) || 0;
  const applyFont = () => { root.style.fontSize = fontStep ? `${100 + fontStep * 10}%` : ''; };
  $$('[data-font]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const d = Number(btn.dataset.font);
      fontStep = d === 0 ? 0 : Math.max(-2, Math.min(4, fontStep + d));
      store.set('apbn-font', fontStep);
      applyFont();
    })
  );
  applyFont();

  $$('.a11y-toggle').forEach((btn) => {
    const cls = `a11y-${btn.dataset.mode}`;
    const key = `apbn-${btn.dataset.mode}`;
    const set = (on) => { root.classList.toggle(cls, on); btn.classList.toggle('is-on', on); btn.setAttribute('aria-pressed', String(on)); };
    set(store.get(key, '0') === '1');
    btn.addEventListener('click', () => {
      const on = !root.classList.contains(cls);
      set(on);
      store.set(key, on ? '1' : '0');
    });
  });

  /* ---------- Language toggle (বাংলা / English) ---------- */
  const translatable = $$('[data-en]');
  translatable.forEach((el) => { el.dataset.bn = el.innerHTML; });
  const setLang = (lang) => {
    translatable.forEach((el) => { el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.bn; });
    root.lang = lang;
    $$('.lang-btn').forEach((b) => {
      const on = b.dataset.lang === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    store.set('apbn-lang', lang);
  };
  $$('.lang-btn').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  setLang(store.get('apbn-lang', 'bn'));

  /* ---------- Global close handlers ---------- */
  document.addEventListener('click', (e) => {
    if (!$('#a11yWrap').contains(e.target)) closeA11y();
    if (!e.target.closest('#searchPanel') && !e.target.closest('.search-open')) closeSearch();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeA11y(); closeSearch(); }
  });

  /* ---------- Sticky nav shadow + back to top ---------- */
  const nav = $('#mainNav');
  const toTop = $('#toTop');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-stuck', nav.getBoundingClientRect().top <= 0 && y > 0);
    toTop.classList.toggle('is-visible', y > 500);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in-view'); io.unobserve(en.target); }
      }),
      { threshold: 0.15 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in-view'));
  }
})();

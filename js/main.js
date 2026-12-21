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
  const root = document.documentElement;

  /* ---------- Icons ---------- */
  if (window.lucide) window.lucide.createIcons();

  /* ---------- Footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Hero slider ---------- */
  const hero = $('#hero');
  if (hero) {
    const stage = $('.hero-stage', hero) || hero;
    const slides = $$('.hero-slide', hero);
    const dots = $$('.hero-dot', hero);
    const playBtn = $('#heroPlay');
    const now = $('#heroNow');
    const total = $('#heroTotal');
    const DELAY = 6500;
    const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
    const holds = new Set(); // what holds the slideshow for a moment: hover, keyboard focus, touch
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;

    hero.style.setProperty('--hero-delay', DELAY + 'ms');

    const num = (n) => {
      const s = String(n).padStart(2, '0');
      return root.lang === 'en' ? s : s.replace(/\d/g, (d) => BN_DIGITS[d]);
    };
    const renderCount = () => {
      if (now) now.textContent = num(index + 1);
      if (total) total.textContent = '/ ' + num(slides.length);
    };

    // restart the progress bar on the active dot while autoplay runs
    const setProgress = () => {
      dots.forEach((d) => d.classList.remove('is-running'));
      if (!timer || !dots[index]) return;
      void dots[index].offsetWidth; // reflow so the animation starts again
      dots[index].classList.add('is-running');
    };

    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        $$('a, button', s).forEach((el) => (on ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1')));
      });
      dots.forEach((d, n) => {
        if (n === index) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
        d.classList.toggle('is-active', n === index);
      });
      renderCount();
      setProgress();
    };

    const stop = () => { if (timer) clearInterval(timer); timer = null; setProgress(); };
    const start = () => {
      stop();
      if (paused || holds.size || document.hidden) return;
      timer = setInterval(() => go(index + 1), DELAY);
      setProgress();
    };
    const setPaused = (on) => {
      paused = on;
      hero.classList.toggle('is-paused', on);
      if (playBtn) playBtn.setAttribute('aria-label', on ? 'Play the slideshow' : 'Pause the slideshow');
      start();
    };

    $$('.hero-arrow', hero).forEach((btn) =>
      btn.addEventListener('click', () => { go(index + Number(btn.dataset.dir)); start(); })
    );
    dots.forEach((d, n) => d.addEventListener('click', () => { go(n); start(); }));
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        holds.clear(); // an explicit play starts at once, even under the pointer
        setPaused(!paused);
      });
    }

    const hold = (key, on) => { if (on) holds.add(key); else holds.delete(key); start(); };
    stage.addEventListener('mouseenter', () => hold('hover', true));
    stage.addEventListener('mouseleave', () => hold('hover', false));
    // keyboard focus holds the slideshow; mouse clicks on the controls do not
    stage.addEventListener('focusin', (e) => {
      if (e.target !== playBtn && e.target.matches(':focus-visible')) hold('focus', true);
    });
    stage.addEventListener('focusout', (e) => {
      if (!stage.contains(e.relatedTarget)) hold('focus', false);
    });

    stage.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const fromSlide = e.target.closest('.hero-slide');
      go(index + (e.key === 'ArrowRight' ? 1 : -1));
      // the slide that had focus is now hidden: carry focus into the new one
      if (fromSlide) { const first = $('a, button', slides[index]); if (first) first.focus(); }
    });

    // touch swipe
    let x0 = null;
    stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; hold('touch', true); }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
      hold('touch', false);
    });

    document.addEventListener('visibilitychange', start);
    document.addEventListener('apbn:lang', renderCount);

    go(0);
    setPaused(paused);
  }

  /* ---------- Former heads timeline: scroll buttons ---------- */
  const headsTrack = $('#headsTrack');
  if (headsTrack) {
    const former = headsTrack.closest('.former');
    const scrollBtns = $$('[data-scroll]', former || document);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const syncScroll = () => {
      const max = headsTrack.scrollWidth - headsTrack.clientWidth - 2;
      if (former) former.classList.toggle('is-scrollable', max > 0);
      scrollBtns.forEach((b) => {
        b.disabled = Number(b.dataset.scroll) < 0 ? headsTrack.scrollLeft <= 2 : headsTrack.scrollLeft >= max;
      });
    };
    scrollBtns.forEach((b) => b.addEventListener('click', () => {
      const card = $('.hc', headsTrack);
      const step = card ? card.getBoundingClientRect().width + 16 : 200;
      headsTrack.scrollBy({ left: Number(b.dataset.scroll) * step * 2, behavior: smooth ? 'smooth' : 'auto' });
    }));
    headsTrack.addEventListener('scroll', syncScroll, { passive: true });
    // the track's width settles after the Tailwind CDN builds its styles, so watch the element itself
    if ('ResizeObserver' in window) new ResizeObserver(syncScroll).observe(headsTrack);
    else window.addEventListener('resize', syncScroll);
    syncScroll();
  }

  /* ---------- Desktop menus (mega panels + dropdowns) ---------- */
  const navItems = $$('#mainNav .nav-item');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const setNavItem = (item, open) => {
    item.classList.toggle('is-open', open);
    $('.nav-trigger', item).setAttribute('aria-expanded', String(open));
    if (!open) delete item.dataset.hover;
  };
  const closeNav = (except) => navItems.forEach((i) => { if (i !== except) setNavItem(i, false); });

  navItems.forEach((item) => {
    const trigger = $('.nav-trigger', item);
    let leaveTimer = null;

    item.addEventListener('mouseenter', () => {
      if (!canHover.matches) return;
      clearTimeout(leaveTimer);
      closeNav(item);
      if (!item.classList.contains('is-open')) {
        setNavItem(item, true);
        item.dataset.hover = '1';
      }
    });
    item.addEventListener('mouseleave', () => {
      if (!canHover.matches) return;
      leaveTimer = setTimeout(() => setNavItem(item, false), 180);
    });

    trigger.addEventListener('click', () => {
      // a menu opened by hovering stays open on the first click instead of snapping shut
      if (item.dataset.hover) { delete item.dataset.hover; return; }
      const open = !item.classList.contains('is-open');
      closeNav(item);
      setNavItem(item, open);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      closeNav(item);
      setNavItem(item, true);
      const first = $('.mega a, .dd a', item);
      if (first) first.focus();
    });
    item.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !item.classList.contains('is-open')) return;
      e.stopPropagation();
      setNavItem(item, false);
      trigger.focus();
    });
    item.addEventListener('focusout', (e) => {
      if (!item.contains(e.relatedTarget)) setNavItem(item, false);
    });
    $$('.mega a, .dd a', item).forEach((a) => a.addEventListener('click', () => setNavItem(item, false)));
  });

  /* ---------- Mobile drawer ---------- */
  const menuToggle = $('#menuToggle');
  const drawer = $('#mobileMenu');
  if (menuToggle && drawer) {
    const panel = $('.drawer-panel', drawer);
    const closeBtn = $('.drawer-close', drawer);
    const subItems = $$('.m-item', drawer);
    const isOpen = () => drawer.classList.contains('is-open');

    const openDrawer = () => {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      menuToggle.setAttribute('aria-expanded', 'true');
      root.classList.add('drawer-open');
      setTimeout(() => closeBtn.focus(), 60);
    };
    const closeDrawer = (returnFocus = true) => {
      if (!isOpen()) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      root.classList.remove('drawer-open');
      if (returnFocus) menuToggle.focus();
    };

    menuToggle.addEventListener('click', openDrawer);
    $$('[data-drawer-close]', drawer).forEach((el) => el.addEventListener('click', () => closeDrawer()));
    $$('a', drawer).forEach((a) => a.addEventListener('click', () => closeDrawer(false)));

    // accordion: one section open at a time
    subItems.forEach((item) => {
      const btn = $(':scope > button', item);
      btn.addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        subItems.forEach((m) => {
          m.classList.remove('is-open');
          $(':scope > button', m).setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // keep Tab inside the open drawer; Escape closes it
    drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeDrawer(); return; }
      if (e.key !== 'Tab') return;
      const focusables = $$('a[href], button:not([disabled])', panel).filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) closeDrawer(false); });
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
    document.dispatchEvent(new CustomEvent('apbn:lang', { detail: lang }));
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
    if (!e.target.closest('#mainNav .nav-item')) closeNav();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeA11y(); closeSearch(); closeNav(); }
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

  /* ---------- Photo gallery: filters + full-screen viewer ---------- */
  const galGrid = $('#galGrid');
  const galView = $('#galView');
  if (galGrid && galView) {
    const items = $$('.gal-item', galGrid);
    const tabs = $$('.gal-tab');
    const img = $('#galImg');
    const count = $('#galCount');
    const text = $('#galText');
    const status = $('#galStatus');
    const LEAD_SIZES = '(min-width: 1280px) 600px, (min-width: 640px) 50vw, 100vw';
    const TILE_SIZES = '(min-width: 1280px) 300px, (min-width: 640px) 25vw, 50vw';
    const isEn = () => root.lang === 'en';
    const num = (n) => n.toLocaleString(isEn() ? 'en' : 'bn-BD');
    let shown = items;
    let at = 0;

    const applyFilter = (name) => {
      shown = items.filter((li) => name === 'all' || li.dataset.group.split(' ').includes(name));
      items.forEach((li) => {
        const lead = li === shown[0];
        li.hidden = !shown.includes(li);
        li.classList.toggle('is-lead', lead);
        $('img', li).sizes = lead ? LEAD_SIZES : TILE_SIZES;
      });
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.filter === name)));
      galGrid.classList.remove('is-changing');
      void galGrid.offsetWidth; // restart the fade
      galGrid.classList.add('is-changing');
      status.textContent = isEn() ? `${num(shown.length)} photos` : `${num(shown.length)}টি ছবি`;
    };
    tabs.forEach((t) => t.addEventListener('click', () => {
      applyFilter(t.dataset.filter);
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }));
    // links elsewhere on the page can open the gallery on one group
    $$('[data-gallery]').forEach((a) => a.addEventListener('click', () => applyFilter(a.dataset.gallery)));

    const show = (i) => {
      at = (i + shown.length) % shown.length;
      const link = $('.gal-link', shown[at]);
      img.classList.add('is-loading');
      img.src = link.href;
      img.alt = $('img', link).alt;
      text.textContent = $('.gal-cap', link).textContent;
      count.textContent = `${num(at + 1)} / ${num(shown.length)}`;
      if (shown.length > 1) new Image().src = $('.gal-link', shown[(at + 1) % shown.length]).href; // have the next one ready
    };
    img.addEventListener('load', () => img.classList.remove('is-loading'));

    galGrid.addEventListener('click', (e) => {
      const link = e.target.closest('.gal-link');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || !galView.showModal) return; // the link itself opens the photo
      e.preventDefault();
      show(shown.indexOf(link.closest('.gal-item')));
      galView.showModal();
      root.classList.add('gal-open');
    });
    $$('[data-step]', galView).forEach((b) => b.addEventListener('click', () => show(at + Number(b.dataset.step))));
    $('#galClose').addEventListener('click', () => galView.close());
    // a click on the empty area around the photo closes the viewer
    img.addEventListener('click', (e) => {
      const box = img.getBoundingClientRect();
      const pad = getComputedStyle(img);
      const left = box.left + parseFloat(pad.paddingLeft);
      const top = box.top + parseFloat(pad.paddingTop);
      const w = box.right - parseFloat(pad.paddingRight) - left;
      const h = box.bottom - parseFloat(pad.paddingBottom) - top;
      const fit = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const outX = Math.abs(e.clientX - (left + w / 2)) > (img.naturalWidth * fit) / 2;
      const outY = Math.abs(e.clientY - (top + h / 2)) > (img.naturalHeight * fit) / 2;
      if (outX || outY) galView.close();
    });
    galView.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(at - 1);
      else if (e.key === 'ArrowRight') show(at + 1);
    });
    galView.addEventListener('close', () => {
      root.classList.remove('gal-open');
      $('.gal-link', shown[at]).focus({ preventScroll: false });
    });

    // swipe
    let startX = null;
    galView.addEventListener('touchstart', (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    galView.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
    });
  }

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

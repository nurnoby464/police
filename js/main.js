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
    const lines = $$('.hero-line', hero); // one line of text per slide
    const dots = $$('.hero-dot', hero);
    const playBtn = $('#heroPlay');
    const DELAY = 3000; // how long each photo has, including the slide itself (.6s in CSS)
    const holds = new Set(); // what holds the slideshow for a moment: a hovered link, keyboard focus, touch
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0;
    let timer = null;

    hero.style.setProperty('--hero-delay', DELAY + 'ms');

    // restart the progress bar on the active dot while autoplay runs
    const setProgress = () => {
      dots.forEach((d) => d.classList.remove('is-running'));
      if (!timer || !dots[index]) return;
      void dots[index].offsetWidth; // reflow so the animation starts again
      dots[index].classList.add('is-running');
    };

    const render = () => {
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      lines.forEach((l, n) => l.classList.toggle('is-active', n === index)); // CSS hides the others, links included
      dots.forEach((d, n) => {
        if (n === index) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
        d.classList.toggle('is-active', n === index);
      });
      setProgress();
    };

    // dir 1 brings the new slide in from the right, -1 from the left
    const go = (i, dir) => {
      const next = (i + slides.length) % slides.length;
      if (next === index) return;
      slides.forEach((s) => s.classList.remove('is-entering', 'is-leaving'));
      stage.style.setProperty('--dir', dir);
      void stage.offsetWidth; // reflow so a slide used a moment ago can animate again
      slides[index].classList.add('is-leaving');
      slides[next].classList.add('is-entering');
      index = next;
      render();
    };
    slides.forEach((s) => s.addEventListener('animationend', (e) => {
      if (e.target === s) s.classList.remove('is-entering', 'is-leaving');
    }));

    const advance = () => {
      const img = $('img', slides[(index + 1) % slides.length]);
      if (!img || img.complete) go(index + 1, 1); // on a slow connection, wait for the photo
      else setProgress();
    };
    const stop = () => { if (timer) clearInterval(timer); timer = null; setProgress(); };
    const start = () => {
      stop();
      if (paused || holds.size || document.hidden) return;
      timer = setInterval(advance, DELAY);
      setProgress();
    };
    const setPaused = (on) => {
      paused = on;
      hero.classList.toggle('is-paused', on);
      if (playBtn) playBtn.setAttribute('aria-label', on ? 'Play the slideshow' : 'Pause the slideshow');
      start();
    };

    $$('.hero-arrow', hero).forEach((btn) =>
      btn.addEventListener('click', () => { const dir = Number(btn.dataset.dir); go(index + dir, dir); start(); })
    );
    dots.forEach((d, n) => d.addEventListener('click', () => { go(n, n > index ? 1 : -1); start(); }));
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        holds.clear(); // an explicit play starts at once
        setPaused(!paused);
      });
    }

    const hold = (key, on) => { if (on) holds.add(key); else holds.delete(key); start(); };
    // keyboard focus holds the slideshow; mouse clicks on the controls do not
    stage.addEventListener('focusin', (e) => {
      if (e.target !== playBtn && e.target.matches(':focus-visible')) hold('focus', true);
    });
    stage.addEventListener('focusout', (e) => {
      if (!stage.contains(e.relatedTarget)) hold('focus', false);
    });

    stage.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      go(index + dir, dir);
    });

    // touch swipe
    let x0 = null;
    stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; hold('touch', true); }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      x0 = null;
      hold('touch', false);
    });
    stage.addEventListener('touchcancel', () => { x0 = null; hold('touch', false); });

    document.addEventListener('visibilitychange', start);

    render();
    setPaused(paused);
  }

  /* ---------- Breaking news bar ---------- */
  // built from the #news list, before the language switch collects its [data-en] elements
  const ticker = $('#ticker');
  const headlines = $$('#news .news-item').slice(0, 4);
  if (ticker && headlines.length) {
    const view = $('.ticker-view', ticker);
    const list = document.createElement('ul');
    list.className = 'ticker-list';
    headlines.forEach((item) => {
      const title = $('.news-title', item);
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = item.getAttribute('href');
      a.innerHTML = title.innerHTML;
      if (title.dataset.en) a.dataset.en = title.dataset.en;
      li.append(a);
      list.append(li);
    });
    const copy = list.cloneNode(true); // follows the first list to close the loop
    copy.setAttribute('aria-hidden', 'true');
    $$('a', copy).forEach((a) => { a.tabIndex = -1; });
    view.append(list, copy);
    ticker.hidden = false;
    // same reading speed whatever the length of the text: 70px a second
    const setSpeed = () => view.style.setProperty('--tick-t', Math.round(list.offsetWidth / 70) + 's');
    setSpeed();
    if ('ResizeObserver' in window) new ResizeObserver(setSpeed).observe(list);
    view.addEventListener('focusout', () => { view.scrollLeft = 0; });
  }

  /* ---------- Head of APBN: gold lights floating up behind the portrait ---------- */
  const lightsCanvas = $('#headLights');
  if (lightsCanvas) {
    const ctx = lightsCanvas.getContext('2d');
    // each colour is drawn once and then only copied
    const sprite = (rgb) => {
      const s = document.createElement('canvas');
      s.width = s.height = 128;
      const g = s.getContext('2d');
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0, .75], [.6, .4], [.85, .28], [1, 0]].forEach(([at, alpha]) => r.addColorStop(at, `rgba(${rgb},${alpha})`));
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
      return s;
    };
    const sprites = [sprite('255,205,100'), sprite('255,236,190'), sprite('214,120,90')];
    const rand = (a, b) => a + Math.random() * (b - a);
    // one in three is a large soft disc, the rest are sparks; x and y are shares of the canvas
    const lights = Array.from({ length: 90 }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: i % 3 ? rand(2, 9) : rand(16, 46),
      speed: rand(.018, .05), phase: rand(0, 6.3), img: sprites[i % 3],
    }));
    const draw = (t) => {
      const { width: w, height: h } = lightsCanvas;
      ctx.clearRect(0, 0, w, h);
      lights.forEach((l) => {
        const x = (l.x + Math.sin(t / 4000 + l.phase) * .015) * w;
        const quiet = w >= 1024 ? x > w * .5 : l.y * h > w * .85; // fainter behind the text
        ctx.globalAlpha = (.68 + .32 * Math.sin(t / 1300 + l.phase)) * (quiet ? .3 : 1);
        ctx.drawImage(l.img, x - l.r, l.y * h - l.r, l.r * 2, l.r * 2);
      });
    };
    const fit = () => {
      lightsCanvas.width = lightsCanvas.offsetWidth;
      lightsCanvas.height = lightsCanvas.offsetHeight;
      draw(performance.now());
    };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(lightsCanvas);

    // moves only while the section is on screen, and not under reduced motion
    let frame = 0;
    let last = 0;
    const tick = (t) => {
      const dt = Math.min(.05, (t - last) / 1000);
      last = t;
      lights.forEach((l) => {
        l.y -= l.speed * dt;
        if (l.y < -.08) { l.y = 1.08; l.x = Math.random(); }
      });
      draw(t);
      frame = requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      new IntersectionObserver((entries) => {
        cancelAnimationFrame(frame);
        if (entries[entries.length - 1].isIntersecting) frame = requestAnimationFrame(tick);
      }).observe(lightsCanvas);
    }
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
    $$('.dd .lang-btn', item).forEach((b) => b.addEventListener('click', () => { setNavItem(item, false); trigger.focus(); }));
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
    if (!e.target.closest('#mainNav .nav-item')) closeNav();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
  });

  /* ---------- Sticky nav: see-through at the top, maroon after scrolling; back to top ---------- */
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

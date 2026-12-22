/* ==========================================================
   Armed Police Battalion (APBN) — site interactions
   ========================================================== */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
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
    const DELAY = 3000; // how long each photo has, including the slide itself (.6s, animate-hero-in)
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
  // built from the .ticker-source list, before the language switch collects its [data-en] elements
  const ticker = $('#ticker');
  const headlines = ticker ? $$('.ticker-source li', ticker) : [];
  if (ticker && headlines.length) {
    const view = $('.ticker-view', ticker);
    const list = document.createElement('ul');
    // stands still under the pointer, while paused, and on keyboard focus so the browser can scroll the link into view
    list.className = 'flex min-w-full flex-none animate-ticker items-center justify-around '
      + 'can-hover:group-hover/ticker:[animation-play-state:paused] group-[.is-paused]/hero:[animation-play-state:paused] '
      + 'group-has-[:focus-visible]/ticker:animate-none motion-reduce:animate-none';
    headlines.forEach((title) => {
      const li = document.createElement('li');
      li.className = 'flex items-center whitespace-nowrap before:mx-5 before:h-[.45rem] before:w-[.45rem] before:flex-none before:rotate-45 before:bg-gold-400';
      const a = document.createElement('span'); // plain text: there is no news page to open
      a.className = 'py-2 text-[1rem] font-medium md:text-[1.08rem]';
      a.innerHTML = title.innerHTML;
      if (title.dataset.en) a.dataset.en = title.dataset.en;
      li.append(a);
      list.append(li);
    });
    const copy = list.cloneNode(true); // follows the first list to close the loop
    copy.setAttribute('aria-hidden', 'true');
    copy.classList.add('motion-reduce:hidden');
    view.append(list, copy);
    ticker.hidden = false;
    // same reading speed whatever the length of the text: 70px a second
    const setSpeed = () => view.style.setProperty('--tick-t', Math.round(list.offsetWidth / 70) + 's');
    setSpeed();
    if ('ResizeObserver' in window) new ResizeObserver(setSpeed).observe(list);
  }

  /* ---------- Mission and Vision photos: endless sliding carousels ---------- */
  // a copy of the first photo follows the last one, so the track always slides forward and never runs back
  const carousel = (mc) => {
    const track = $('.mc-track', mc);
    const slides = $$('.mc-slide', mc);
    const dots = $$('.mc-dot', mc);
    const count = $('.mc-count', mc);
    const playBtn = $('.mc-play', mc);
    const MC_DELAY = 2500; // time per photo, including the .6s slide
    const total = slides.length;
    const first = slides[0].cloneNode(true); // made before the language switch collects [data-en], so it is translated too
    first.setAttribute('aria-hidden', 'true');
    first.inert = true;
    track.append(first);

    let at = 0; // 0 … total; total is the copy of the first photo
    let timer = null;
    let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let onScreen = false;
    const holds = new Set();
    const num = (v) => v.toLocaleString(root.lang === 'en' ? 'en' : 'bn-BD');

    const place = (animate) => {
      if (!animate) track.style.transition = 'none';
      track.style.transform = `translateX(${-at * 100}%)`;
      if (!animate) { void track.offsetWidth; track.style.transition = ''; }
      const shown = at % total;
      slides.forEach((sl, n) => sl.setAttribute('aria-hidden', String(n !== shown)));
      dots.forEach((d, n) => {
        d.classList.toggle('is-active', n === shown);
        if (n === shown) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      if (count) count.textContent = `${num(shown + 1)} / ${num(total)}`;
    };
    const go = (to) => {
      if (at === total) { at = 0; place(false); if (to > total) to -= total; } // still on the copy: stand on the real first photo
      if (to < 0) { at = total; place(false); to = total - 1; } // going back from the first: jump to the copy, then slide
      at = to;
      place(true);
    };
    // after sliding onto the copy, swap to the real first photo without movement
    track.addEventListener('transitionend', (e) => {
      if (e.target === track && at === total) { at = 0; place(false); }
    });

    const stop = () => { clearInterval(timer); timer = null; };
    const start = (now) => {
      stop();
      if (paused || holds.size || !onScreen || document.hidden) return;
      if (now === true) go(at + 1); // coming on screen: slide at once, without waiting a full turn
      timer = setInterval(() => go(at + 1), MC_DELAY);
    };
    const hold = (key, on) => { if (on) holds.add(key); else holds.delete(key); start(); };
    const setPaused = (on) => {
      paused = on;
      playBtn.classList.toggle('is-paused', on);
      playBtn.setAttribute('aria-label', on ? 'Play the photos' : 'Pause the photos');
      start();
    };

    $('.mc-prev', mc).addEventListener('click', () => { go((at % total) - 1); start(); });
    $('.mc-next', mc).addEventListener('click', () => { go(at + 1); start(); });
    dots.forEach((d, n) => d.addEventListener('click', () => { go(n); start(); }));
    playBtn.addEventListener('click', () => setPaused(!paused));

    // holds while the pointer is on it (unless data-hover="run"), on keyboard focus and on touch
    if (mc.dataset.hover !== 'run') { // data-hover="run" keeps it sliding under the pointer (#visionCarousel)
      mc.addEventListener('mouseenter', () => hold('pointer', true));
      mc.addEventListener('mouseleave', () => hold('pointer', false));
    }
    mc.addEventListener('focusin', (e) => { if (e.target !== playBtn && e.target.matches(':focus-visible')) hold('focus', true); });
    mc.addEventListener('focusout', (e) => { if (!mc.contains(e.relatedTarget)) hold('focus', false); });
    let x0 = null;
    mc.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; hold('touch', true); }, { passive: true });
    mc.addEventListener('touchend', (e) => {
      if (x0 !== null) {
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 45) go(dx < 0 ? at + 1 : (at % total) - 1);
      }
      x0 = null;
      hold('touch', false);
    });
    mc.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(at + 1);
      else if (e.key === 'ArrowLeft') go((at % total) - 1);
    });

    // moves only while it is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        const was = onScreen;
        onScreen = entries[entries.length - 1].isIntersecting;
        start(onScreen && !was);
      }, { threshold: 0.3 }).observe(mc);
    } else onScreen = true;
    document.addEventListener('visibilitychange', start);
    document.addEventListener('apbn:lang', () => place(false));

    place(false);
    setPaused(paused);
  };
  ['#missionCarousel', '#visionCarousel'].forEach((id) => { const el = $(id); if (el) carousel(el); });

  /* ---------- News cards: three to a page, with page buttons under them ---------- */
  const newsPager = $('#newsPager');
  if (newsPager) {
    const PER = 3;
    const items = $$('#news ul > li');
    const pages = Math.ceil(items.length / PER);
    const numbers = $('#newsPages');
    const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
    const english = () => root.lang === 'en';
    let page = 0;
    const nums = Array.from({ length: pages }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'grid h-11 w-11 place-items-center rounded-full border border-white/40 font-bn text-[1rem] font-bold text-white transition-colors hover:border-gold-400 hover:text-gold-300 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-gold-400 [&.is-active]:border-gold-400 [&.is-active]:bg-gold-400 [&.is-active]:text-maroon-900';
      b.addEventListener('click', () => show(i, true));
      numbers.appendChild(b);
      return b;
    });
    const show = (p, jump) => {
      page = Math.max(0, Math.min(pages - 1, p));
      items.forEach((li, i) => {
        const on = Math.floor(i / PER) === page;
        li.classList.toggle('hidden', !on);
        if (on && jump) { li.classList.remove('in-view'); void li.offsetWidth; li.classList.add('in-view'); } // fade the new page in
      });
      nums.forEach((b, i) => {
        b.textContent = english() ? String(i + 1) : bn(i + 1);
        b.classList.toggle('is-active', i === page);
        b.setAttribute('aria-label', (english() ? 'Page ' : 'পাতা ') + (i + 1));
        if (i === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
      $('[data-page="prev"]', newsPager).disabled = page === 0;
      $('[data-page="next"]', newsPager).disabled = page === pages - 1;
      // on a phone the cards are stacked, so bring the top of the section back into view
      if (jump) {
        const top = $('#news').getBoundingClientRect().top;
        if (top < 0) $('#news').scrollIntoView({ behavior: 'smooth' });
      }
    };
    $('[data-page="prev"]', newsPager).addEventListener('click', () => show(page - 1, true));
    $('[data-page="next"]', newsPager).addEventListener('click', () => show(page + 1, true));
    $$('.lang-btn').forEach((b) => b.addEventListener('click', () => setTimeout(() => show(page), 0)));
    if (pages > 1) newsPager.hidden = false;
    show(0);
  }

  /* ---------- News cards: "Read more" opens the whole post in a pop-up ---------- */
  const newsView = $('#newsView');
  if (newsView && newsView.showModal) {
    const pane = $('.overflow-y-auto', newsView);
    let from = null;
    $$('.news-more').forEach((btn) => btn.addEventListener('click', () => {
      const card = btn.closest('article');
      const pic = $('img', card);
      const tag = $('a > span', card);
      const time = $('time', card);
      $('#newsViewImg').src = pic.src;
      $('#newsViewImg').classList.toggle('grayscale', pic.classList.contains('grayscale'));
      $('#newsViewTag').className = tag.className.replace('right-3 top-3', 'right-4 top-4');
      $('#newsViewTag').innerHTML = tag.innerHTML;
      $('#newsViewDate').innerHTML = time.innerHTML;
      $('#newsViewDate').setAttribute('datetime', time.getAttribute('datetime'));
      $('#newsViewTitle').textContent = $('h3', card).textContent.trim();
      $('#newsViewText').textContent = $('p', card).textContent.trim();
      $('#newsViewLink').href = $('h3 a', card).href;
      from = btn;
      newsView.showModal();
      pane.scrollTop = 0;
      root.classList.add('news-open');
    }));
    $$('#newsViewClose, [data-news-close]', newsView).forEach((b) => b.addEventListener('click', () => newsView.close()));
    // a click on the dark area around the pop-up closes it
    newsView.addEventListener('click', (e) => { if (e.target === newsView) newsView.close(); });
    newsView.addEventListener('close', () => {
      root.classList.remove('news-open');
      if (from) from.focus();
    });
  }

  /* ---------- Videos: a thumbnail until clicked, then the YouTube player in its place ---------- */
  // the player loads only on request, from youtube-nocookie.com, so the page stays light
  $$('.yt-play').forEach((btn) => btn.addEventListener('click', () => {
    const player = document.createElement('iframe');
    player.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    player.title = btn.dataset.title;
    player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.allowFullscreen = true;
    player.className = 'absolute inset-0 h-full w-full';
    btn.parentElement.querySelectorAll('.yt-over').forEach((el) => el.remove()); // the 'Watch on YouTube' pill; the player has its own
    btn.replaceWith(player);
  }));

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
  };
  $$('.lang-btn').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  setLang('bn'); // the page always opens in Bangla; English is only in the phone menu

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

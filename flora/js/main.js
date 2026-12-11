/* Flora — interactions (Anime.js v4) */
(() => {
  'use strict';

  window.__floraReady = true;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const A = window.anime;
  const hasAnime = !!(A && A.animate);

  // If the library failed to load or motion is reduced, show everything in its final state.
  if (!hasAnime || reduced) root.classList.add('no-anim');

  /* ---------- Thin wrappers (work with or without Anime.js) ---------- */
  const noop = { pause() {}, resume() {}, play() {}, cancel() {}, revert() {}, then(f) { f && f(); return Promise.resolve(); } };

  function animate(targets, params) {
    if (hasAnime) return A.animate(targets, params);
    // Fallback: jump to the end and fire callbacks so the UI keeps working.
    const d = params.duration ?? 0;
    const t = setTimeout(() => params.onComplete && params.onComplete(), typeof d === 'number' ? d : 0);
    return { ...noop, pause() { clearTimeout(t); }, cancel() { clearTimeout(t); } };
  }
  const stagger = (v, o) => (hasAnime ? A.stagger(v, o) : 0);

  /* ---------- Hero wordmark: split into chars ---------- */
  const word = $('.hero__word');
  if (word) {
    word.innerHTML = word.textContent.trim().split('').map(c => `<span class="char">${c}</span>`).join('');
  }

  /* ---------- Hero intro ---------- */
  function heroIntro() {
    if (!hasAnime || reduced) return;
    const tl = A.createTimeline({ defaults: { ease: 'outExpo', duration: 1400 } });
    tl.add('.hero__img', { scale: [1.18, 1], duration: 2400, ease: 'outQuart' }, 0)
      .add('.hero__word .char', { translateY: ['30%', '0%'], opacity: [0, 1], delay: stagger(70) }, 150)
      .add('.hero .line > span', { translateY: ['105%', '0%'], delay: stagger(110) }, 450)
      .add('.hero__eyebrow', { opacity: [0, 1], translateY: [12, 0], duration: 900 }, 600)
      .add('.hero__lead', { opacity: [0, 1], translateY: [16, 0], duration: 1000 }, 800)
      .add('.hero__actions', { opacity: [0, 1], translateY: [16, 0], duration: 1000 }, 900)
      .add('.hero__card', {
        opacity: [0, 1], translateY: [24, 0], duration: 1100,
        // hand the card back to CSS so its hover lift works
        onComplete: () => $$('.hero__card').forEach(el => { el.classList.add('is-in'); el.style.removeProperty('transform'); el.style.removeProperty('opacity'); }),
      }, 1000);
  }

  // Start the intro once the hero image is ready, so the zoom never plays on a blank frame.
  const heroImg = $('.hero__img');
  let introStarted = false;
  const startIntro = () => { if (!introStarted) { introStarted = true; heroIntro(); } };
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener('load', startIntro, { once: true });
    heroImg.addEventListener('error', startIntro, { once: true });
    setTimeout(startIntro, 1200); // never wait forever
  } else startIntro();

  /* ---------- Scroll-linked parallax ---------- */
  if (hasAnime && !reduced && A.onScroll) {
    A.animate('.hero__word', {
      translateY: ['0%', '-35%'],
      ease: 'linear',
      autoplay: A.onScroll({ target: '.hero', enter: { target: 'top', container: 'top' }, leave: { target: 'bottom', container: 'top' }, sync: true }),
    });
    A.animate('.hero__media', {
      translateY: ['0%', '18%'],
      ease: 'linear',
      autoplay: A.onScroll({ target: '.hero', enter: { target: 'top', container: 'top' }, leave: { target: 'bottom', container: 'top' }, sync: true }),
    });
    A.animate('.wide__media img', {
      translateY: ['-8%', '8%'],
      ease: 'linear',
      autoplay: A.onScroll({ target: '.wide', enter: { target: 'top', container: 'bottom' }, leave: { target: 'bottom', container: 'top' }, sync: true }),
    });
  }

  /* ---------- Reveal on scroll (once) ---------- */
  function countUp(el) {
    const end = +el.dataset.count;
    const space = el.dataset.format === 'space';
    const fmt = v => {
      const n = Math.round(v);
      return space ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(n);
    };
    if (!hasAnime || reduced) { el.textContent = fmt(end); return; }
    const o = { v: 0 };
    el.textContent = fmt(0);
    A.animate(o, { v: end, duration: 1800, ease: 'outExpo', onUpdate: () => { el.textContent = fmt(o.v); } });
  }

  if (hasAnime && !reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      const shown = entries.filter(e => e.isIntersecting).map(e => e.target);
      if (!shown.length) return;
      shown.forEach(el => io.unobserve(el));
      const imgs = shown.filter(el => el.classList.contains('reveal-img'));
      const rest = shown.filter(el => !el.classList.contains('reveal-img'));
      if (rest.length) {
        A.animate(rest, {
          opacity: [0, 1], translateY: [24, 0], duration: 1000, ease: 'outExpo', delay: stagger(70),
          onComplete: () => rest.forEach(el => { el.classList.add('is-in'); el.style.removeProperty('transform'); el.style.removeProperty('opacity'); }),
        });
        rest.forEach(el => $$('[data-count]', el).forEach(countUp));
      }
      imgs.forEach(el => {
        A.animate(el, { clipPath: ['inset(12% 6% 12% 6% round 24px)', 'inset(0% 0% 0% 0% round 24px)'], duration: 1400, ease: 'outExpo' });
        A.animate($('img', el), { scale: [1.15, 1], duration: 1800, ease: 'outExpo' });
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    $$('.reveal, .reveal-card, .reveal-img').forEach(el => io.observe(el));
  }

  /* ---------- Header: solid on scroll, hide while scrolling down ---------- */
  const header = $('#header');
  const menu = $('#menu');
  let lastY = window.scrollY;
  let ticking = false;
  function onScrollHeader() {
    const y = window.scrollY;
    header.classList.toggle('is-solid', y > 24);
    const menuOpen = !menu.hidden;
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (!menuOpen && goingDown && y > window.innerHeight * 0.8) header.classList.add('is-hidden');
    else if (goingUp || y < 80 || menuOpen) header.classList.remove('is-hidden');
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScrollHeader); } }, { passive: true });
  onScrollHeader();

  // Current section in nav
  const navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    const map = new Map(navLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const sio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const a = map.get(e.target.id);
        if (a && e.isIntersecting) { navLinks.forEach(l => { l.classList.remove('is-current'); l.removeAttribute('aria-current'); }); a.classList.add('is-current'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) sio.observe(s); });
  }

  /* ---------- Scroll lock (shared by menu and tour) ---------- */
  let locks = 0;
  const lock = () => { if (locks++ === 0) { const sw = window.innerWidth - root.clientWidth; root.style.overflow = 'hidden'; if (sw > 0) document.body.style.paddingRight = sw + 'px'; } };
  const unlock = () => { if (locks > 0 && --locks === 0) { root.style.overflow = ''; document.body.style.paddingRight = ''; } };

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  function openMenu() {
    menu.hidden = false;
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    header.classList.remove('is-hidden');
    header.classList.add('is-solid');
    lock();
    if (hasAnime && !reduced) {
      A.animate(menu, { opacity: [0, 1], duration: 250, ease: 'outQuad' });
      A.animate('.menu__nav a', { opacity: [0, 1], translateY: [24, 0], duration: 700, delay: stagger(50, { start: 80 }), ease: 'outExpo' });
      A.animate('.menu__note', { opacity: [0, 1], duration: 600, delay: 350 });
    }
  }
  function closeMenu(focusBurger = true) {
    if (menu.hidden) return;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    const done = () => { menu.hidden = true; unlock(); onScrollHeader(); };
    if (hasAnime && !reduced) A.animate(menu, { opacity: [1, 0], duration: 180, ease: 'inQuad', onComplete: done });
    else done();
    if (focusBurger) burger.focus();
  }
  burger.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  $$('a', menu).forEach(a => a.addEventListener('click', () => closeMenu(false)));
  window.addEventListener('resize', () => { if (window.innerWidth >= 1024) closeMenu(false); });

  /* ---------- Accordion ---------- */
  $$('.acc__btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.acc__item');
      const open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Gallery filter ---------- */
  const grid = $('#grid');
  const items = $$('.grid__item', grid);
  const chips = $$('.filters .chip');
  let filterToken = 0;
  chips.forEach(chip => chip.addEventListener('click', () => {
    if (chip.classList.contains('is-active')) return;
    chips.forEach(c => { const on = c === chip; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', String(on)); });
    const f = chip.dataset.filter;
    const token = ++filterToken;
    const visible = items.filter(i => !i.classList.contains('is-hidden'));
    const apply = () => {
      if (token !== filterToken) return;
      items.forEach(i => { i.classList.toggle('is-hidden', !(f === 'all' || i.dataset.cat === f)); i.style.opacity = ''; i.style.transform = ''; });
      const now = items.filter(i => !i.classList.contains('is-hidden'));
      if (hasAnime && !reduced) A.animate(now, { opacity: [0, 1], translateY: [16, 0], scale: [0.98, 1], duration: 600, delay: stagger(40), ease: 'outExpo' });
    };
    if (hasAnime && !reduced && visible.length) {
      if (A.remove) A.remove(items);
      A.animate(visible, { opacity: 0, scale: 0.97, duration: 180, ease: 'inQuad', onComplete: apply });
    } else apply();
  }));

  /* ---------- Fullscreen tour ---------- */
  const SERIES = {
    daisies: {
      name: 'Ромашки', slides: [
        { src: 'img/daisy-field-800.webp', title: 'Поле у моря', text: 'Двадцать минут до заката: солнце садится за остров, ромашки светятся изнутри.' },
        { src: 'img/daisy-sunset-2400.webp', srcSm: 'img/daisy-sunset-1000.webp', title: 'Последний свет', text: 'Снято на открытой диафрагме, почти на уровне земли.' },
        { src: 'img/daisy-black-1600.webp', srcSm: 'img/daisy-black-800.webp', title: 'Одна из тысячи', text: 'Тот же вечер, тот же цветок — только фон ушёл в тень.' },
      ],
    },
    lavender: {
      name: 'Лаванда', slides: [
        { src: 'img/lavender-1600.webp', srcSm: 'img/lavender-800.webp', title: 'Лавандовый ряд', text: 'Ряды уходят к солнцу — так поле само ведёт взгляд.' },
        { src: 'img/cosmos-1600.webp', srcSm: 'img/cosmos-800.webp', title: 'Космея', text: 'По краям лавандового поля всегда растёт что-нибудь непослушное.' },
        { src: 'img/sakura-sky-1600.webp', srcSm: 'img/sakura-sky-800.webp', title: 'Розовое небо', text: 'Утро после — ветка у дороги на обратном пути.' },
        { src: 'img/fuji-1600.webp', srcSm: 'img/fuji-800.webp', title: 'Гора', text: 'Единственный кадр серии, где цветы — не главные.' },
      ],
    },
    poppies: {
      name: 'Маки', slides: [
        { src: 'img/poppies-1600.webp', srcSm: 'img/poppies-800.webp', title: 'Маки', text: 'Снизу, против солнца: лепестки становятся прозрачными.' },
        { src: 'img/orange-poppies-1600.webp', srcSm: 'img/orange-poppies-800.webp', title: 'Эшшольция', text: 'Калифорнийский мак закрывается к вечеру — снимать нужно до четырёх.' },
        { src: 'img/tulips-sky-1600.webp', srcSm: 'img/tulips-sky-800.webp', title: 'Тюльпаны', text: 'Соседнее поле. Не удержалась.' },
        { src: 'img/tulips-gold-1600.webp', srcSm: 'img/tulips-gold-800.webp', title: 'Золотой час', text: 'Длинный объектив сжимает поле в одну тёплую полосу.' },
      ],
    },
    sunflowers: {
      name: 'Подсолнухи', slides: [
        { src: 'img/sunflower-field-1600.webp', srcSm: 'img/sunflower-field-800.webp', title: 'Подсолнух', text: 'Самый высокий в поле — почти два метра.' },
        { src: 'img/sunflower-1600.webp', srcSm: 'img/sunflower-800.webp', title: 'На просвет', text: 'Солнце сзади превращает лепестки в витраж.' },
        { src: 'img/sunflowers-1600.webp', srcSm: 'img/sunflowers-800.webp', title: 'Тысяча солнц', text: 'Все смотрят на восток — кроме одного.' },
      ],
    },
  };
  const ORDER = ['daisies', 'lavender', 'poppies', 'sunflowers'];
  const DURATION = 4000;

  const tour = $('#tour');
  const stage = $('.tour__stage', tour);
  const bars = $('.tour__bars', tour);
  const tSeries = $('.tour__series', tour);
  const tCount = $('.tour__count', tour);
  const tTitle = $('.tour__title', tour);
  const tText = $('.tour__text', tour);
  const tCaption = $('.tour__caption', tour);
  const btnNext = $('.tour__next', tour);
  const btnNextLabel = $('.tour__next-label', tour);
  const btnPrev = $('.tour__prev', tour);
  const btnPause = $('.tour__pause', tour);
  const btnPauseLabel = $('.tour__pause-label', tour);
  const btnClose = $('.tour__close', tour);
  const smallScreen = () => window.matchMedia('(max-width: 767px)').matches;

  const T = { slides: [], i: -1, auto: true, paused: false, token: 0, progress: null, kb: null, returnFocus: null, open: false };
  const pad = n => String(n).padStart(2, '0');
  const pick = s => (smallScreen() && s.srcSm ? s.srcSm : s.src);

  function buildSlides(key) {
    const keys = key === 'all' ? ORDER : [key];
    return keys.flatMap(k => SERIES[k].slides.map(s => ({ ...s, series: SERIES[k].name })));
  }

  function renderBars() {
    bars.innerHTML = T.slides.map(() => '<i><b></b></i>').join('');
  }

  function setBars(i) {
    $$('i', bars).forEach((bar, k) => {
      bar.classList.toggle('is-done', k < i || (!T.auto && k === i));
      const b = $('b', bar);
      if (k !== i || !T.auto) b.style.transform = '';
    });
  }

  function startProgress() {
    if (T.progress) T.progress.cancel?.() ?? T.progress.pause();
    T.progress = null;
    if (!T.auto) return;
    const b = $$('i', bars)[T.i]?.querySelector('b');
    if (!b) return;
    if (hasAnime) {
      T.progress = A.animate(b, {
        scaleX: [0, 1], duration: DURATION, ease: 'linear',
        onComplete: () => { if (T.open && !T.paused) next(); },
      });
      if (T.paused) T.progress.pause();
    } else {
      b.style.transform = 'scaleX(1)';
      const id = setTimeout(() => { if (T.open && !T.paused) next(); }, DURATION);
      T.progress = { pause() { clearTimeout(id); }, resume() { startProgress(); }, cancel() { clearTimeout(id); } };
    }
  }

  function preload(i) {
    const s = T.slides[i];
    if (s) { const im = new Image(); im.decoding = 'async'; im.src = pick(s); }
  }

  async function go(i, dir = 1) {
    if (i < 0 || i >= T.slides.length) return;
    const token = ++T.token;
    T.i = i;
    const s = T.slides[i];

    // UI text first, so buttons answer immediately
    tSeries.textContent = s.series;
    tCount.textContent = `${pad(i + 1)} / ${pad(T.slides.length)}`;
    const nxt = T.slides[i + 1];
    btnNextLabel.textContent = nxt ? `Дальше: ${nxt.title}` : 'Закрыть тур';
    btnNext.setAttribute('aria-label', nxt ? `Следующий кадр: ${nxt.title}` : 'Закрыть тур');
    if (i === 0 && document.activeElement === btnPrev) btnNext.focus({ preventScroll: true });
    btnPrev.hidden = i === 0;
    setBars(i);
    if (T.progress) { T.progress.cancel?.() ?? T.progress.pause(); T.progress = null; }

    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.src = pick(s);
    try { await img.decode(); } catch (e) { /* show anyway */ }
    if (token !== T.token || !T.open) return;

    // A tall photo on a wide screen is shown whole, over a blurred copy of itself,
    // instead of being cropped and upscaled.
    const slide = document.createElement('div');
    slide.className = 'tour__slide';
    const imgRatio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const screenRatio = window.innerWidth / window.innerHeight;
    if (imgRatio < screenRatio * 0.72) {
      slide.classList.add('is-contain');
      const bg = img.cloneNode();
      bg.className = 'tour__bg';
      slide.appendChild(bg);
    }
    img.className = 'tour__img';
    slide.appendChild(img);

    const olds = $$('.tour__slide', stage);
    stage.appendChild(slide);

    if (hasAnime && !reduced) {
      A.animate(slide, { opacity: [0, 1], duration: 700, ease: 'outQuad', onComplete: () => olds.forEach(o => o.remove()) });
      if (T.kb) T.kb.pause();
      const contain = slide.classList.contains('is-contain');
      T.kb = A.animate(img, { scale: contain ? [1.05, 1] : [1.12, 1], translateX: contain ? 0 : [`${dir * 2}%`, '0%'], duration: DURATION + 2000, ease: 'outSine' });
      A.animate([tTitle, tText], { opacity: [0, 1], translateY: [32, 0], duration: 900, delay: stagger(90), ease: 'outExpo' });
    } else {
      olds.forEach(o => o.remove());
    }
    tTitle.textContent = s.title;
    tText.textContent = s.text || '';

    startProgress();
    preload(i + 1);
  }

  function next() { if (T.i < T.slides.length - 1) go(T.i + 1, 1); else closeTour(); }
  function prev() { if (T.i > 0) go(T.i - 1, -1); }

  function setPaused(p) {
    T.paused = p;
    tour.classList.toggle('is-paused', p);
    btnPause.setAttribute('aria-label', p ? 'Продолжить' : 'Пауза');
    btnPauseLabel.textContent = p ? 'Продолжить' : 'Пауза';
    if (!T.progress) return;
    if (p) T.progress.pause(); else (T.progress.resume ? T.progress.resume() : T.progress.play());
    if (T.kb) { if (p) T.kb.pause(); else (T.kb.resume ? T.kb.resume() : T.kb.play()); }
  }

  // Everything behind the dialog is unreachable while it is open
  const behind = [$('#header'), $('#main'), $('.footer'), $('#menu'), $('.skip')];
  const setInert = on => behind.forEach(el => { if (el) el.inert = on; });

  function openTour(slides, start = 0, { auto = true } = {}) {
    if (T.open) return;
    T.slides = slides; T.auto = auto; T.open = true; T.i = -1;
    T.returnFocus = document.activeElement;
    tour.classList.toggle('is-manual', !auto);
    setPaused(false);
    renderBars();
    tTitle.textContent = ''; tText.textContent = '';
    stage.innerHTML = '';
    tour.hidden = false;
    closeMenu(false);
    setInert(true);
    lock();
    if (hasAnime && !reduced) A.animate(tour, { opacity: [0, 1], duration: 300, ease: 'outQuad' });
    go(start, 1);
    btnClose.focus({ preventScroll: true });
  }

  function closeTour() {
    if (!T.open) return;
    T.open = false; T.token++;
    if (T.progress) { T.progress.cancel?.() ?? T.progress.pause(); T.progress = null; }
    if (T.kb) T.kb.pause();
    setInert(false);
    const done = () => {
      tour.hidden = true; stage.innerHTML = ''; tour.style.opacity = '';
      unlock();
      if (T.returnFocus && T.returnFocus.focus) T.returnFocus.focus({ preventScroll: true });
    };
    if (hasAnime && !reduced) A.animate(tour, { opacity: [1, 0], duration: 200, ease: 'inQuad', onComplete: done });
    else done();
  }

  btnNext.addEventListener('click', next);
  btnPrev.addEventListener('click', prev);
  btnClose.addEventListener('click', closeTour);
  btnPause.addEventListener('click', () => setPaused(!T.paused));

  document.addEventListener('keydown', e => {
    if (!T.open) {
      if (e.key === 'Escape' && !menu.hidden) closeMenu();
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); closeTour(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === ' ' && T.auto && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); setPaused(!T.paused); }
    else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = $$('button:not([disabled])', tour).filter(b => !b.hidden && b.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Swipe (touch & pen) — ignore drags that start on controls
  let sx = null, sy = null;
  tour.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.target.closest('button')) return; sx = e.clientX; sy = e.clientY; });
  tour.addEventListener('pointerup', e => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) (dx < 0 ? next() : prev());
  });
  tour.addEventListener('pointercancel', () => { sx = sy = null; });

  // Pause when the tab is hidden, so the tour doesn't race ahead in the background
  let pausedByHide = false;
  document.addEventListener('visibilitychange', () => {
    if (!T.open || !T.auto) return;
    if (document.hidden && !T.paused) { pausedByHide = true; setPaused(true); }
    else if (!document.hidden && pausedByHide) { pausedByHide = false; setPaused(false); }
  });

  $$('[data-tour]').forEach(el => el.addEventListener('click', () => openTour(buildSlides(el.dataset.tour))));

  // Gallery → same viewer, manual mode
  items.forEach(item => {
    $('.grid__btn', item).addEventListener('click', () => {
      const vis = items.filter(i => !i.classList.contains('is-hidden'));
      const slides = vis.map(i => {
        const im = $('img', i);
        const sm = im.getAttribute('src');
        return { src: sm.replace('-800.', '-1600.'), srcSm: sm, title: $('.grid__cap', i).textContent, text: im.alt, series: 'Кадры' };
      });
      openTour(slides, vis.indexOf(item), { auto: false });
    });
  });

  /* ---------- Contact form ---------- */
  const form = $('#form');
  const done = $('.form__done', form);
  const submit = $('.form__submit', form);
  const rules = {
    name: v => (v.trim().length >= 2 ? '' : 'Напишите, как к вам обращаться'),
    contact: v => {
      const t = v.trim();
      if (!t) return 'Оставьте телефон или ник в Telegram';
      const digits = t.replace(/\D/g, '');
      if (/^@?[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(t)) return ''; // Telegram: 5–32 chars, starts with a letter
      if (digits.length >= 10 && digits.length <= 15 && /^[+\d\s()\-]+$/.test(t)) return '';
      return 'Похоже на опечатку: нужен номер вроде +7 900 000-00-00 или @username';
    },
  };
  function check(input) {
    const fn = rules[input.name];
    if (!fn) return true;
    const msg = fn(input.value);
    const field = input.closest('.field');
    field.classList.toggle('has-error', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    $('.field__err', field).textContent = msg;
    return !msg;
  }
  $$('input[required]', form).forEach(inp => {
    inp.addEventListener('blur', () => { if (inp.value) check(inp); });
    inp.addEventListener('input', () => { if (inp.closest('.field').classList.contains('has-error')) check(inp); });
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (submit.getAttribute('aria-busy') === 'true' || !done.hidden) return;
    const req = $$('input[required]', form);
    const bad = req.filter(i => !check(i));
    if (bad.length) {
      bad[0].focus();
      if (hasAnime && !reduced) A.animate(bad.map(i => i.closest('.field')), { translateX: [0, -6, 6, -4, 4, 0], duration: 400, ease: 'inOutQuad' });
      return;
    }
    submit.setAttribute('aria-busy', 'true');
    $('.form__submit-label', form).textContent = 'Отправляем…';
    // Demo: no backend yet — connect your endpoint here (fetch POST) when ready.
    setTimeout(() => {
      submit.removeAttribute('aria-busy');
      $('.form__submit-label', form).textContent = 'Отправить заявку';
      done.hidden = false;
      if (hasAnime && !reduced) {
        A.animate(done, { opacity: [0, 1], duration: 300, ease: 'outQuad' });
        A.animate($$('h3, p, button', done), { opacity: [0, 1], translateY: [12, 0], duration: 700, delay: stagger(60, { start: 200 }), ease: 'outExpo' });
        try {
          const paths = A.svg.createDrawable($$('svg circle, svg path', done));
          A.animate(paths, { draw: ['0 0', '0 1'], duration: 900, delay: stagger(250), ease: 'inOutQuad' });
        } catch (err) { /* drawable unsupported — static icon is fine */ }
      }
      $('[data-form-reset]', done).focus({ preventScroll: true });
    }, 900);
  });
  $('[data-form-reset]', form).addEventListener('click', () => {
    form.reset();
    $$('.field', form).forEach(f => f.classList.remove('has-error'));
    $$('.field__err', form).forEach(p => { p.textContent = ''; });
    done.hidden = true;
    $('#f-name').focus();
  });
})();

/* eMP Digital — main.js
   1. Јазик (MK / EN)   2. Дневен / ноќен режим   3. Мобилно мени
   4. Одбројување       5. Анимации при скролање  6. Видеа од проекти
   7. Модали „Дознај повеќе“ */
(function () {
  'use strict';
  var root = document.documentElement;
  var I18N = window.I18N || { mk: {}, en: {} };
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- 1. Јазик ---------- */
  var META = {
    mk: { title: 'eMPe Digital — Дигитални покани, веб страни и Smart Pet ID',
          desc: 'Дигитални покани со RSVP и одбројување, модерни веб страни и Smart Pet ID профили за миленичиња. Дигитално. Лично. Твое.',
          menu: 'Мени', theme: 'Дневен / ноќен режим', skip: 'Прескокни до содржината' },
    en: { title: 'eMPe Digital — Digital invitations, websites and Smart Pet ID',
          desc: 'Digital invitations with RSVP and countdown, modern websites and Smart Pet ID profiles. Digital. Personal. Yours.',
          menu: 'Menu', theme: 'Light / dark mode', skip: 'Skip to content' }
  };
  function setLang(lang) {
    if (!I18N[lang]) lang = 'mk';
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var v = I18N[lang][el.getAttribute('data-t')];
      if (v != null) el.innerHTML = v;
    });
    root.setAttribute('lang', lang);
    document.title = META[lang].title;
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', META[lang].desc);
    var mb = document.getElementById('menuBtn'); if (mb) mb.setAttribute('aria-label', META[lang].menu);
    var tb = document.querySelector('.theme'); if (tb) tb.setAttribute('aria-label', META[lang].theme);
    var sk = document.querySelector('.skip'); if (sk) sk.textContent = META[lang].skip;
    document.querySelectorAll('.mclose').forEach(function (c) { c.setAttribute('aria-label', lang === 'en' ? 'Close' : 'Затвори'); });
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-l') === lang ? 'true' : 'false');
    });
    store('empe-lang', lang);
  }
  /* Клик било каде на прекинувачот MK/EN го менува јазикот */
  var langBox = document.querySelector('.lang');
  if (langBox) {
    langBox.style.cursor = 'pointer';
    langBox.addEventListener('click', function (e) {
      e.preventDefault();
      setLang((root.getAttribute('lang') || 'mk') === 'mk' ? 'en' : 'mk');
    });
  }

  /* ---------- 2. Тема ---------- */
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'light' ? '#F6F5F9' : '#070707');
    store('empe-mode', t);
  }
  var themeBtn = document.querySelector('.theme');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });
  setTheme(root.getAttribute('data-theme') || 'dark');
  setLang(read('empe-lang') || 'mk');

  /* ---------- 3. Мобилно мени ---------- */
  var btn = document.getElementById('menuBtn'), menu = document.getElementById('mobileMenu');
  function closeMenu() { if (!menu) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('menu-open'); }
  function openMenu() { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); document.body.classList.add('menu-open'); var a = menu.querySelector('a'); if (a) a.focus(); }
  if (btn && menu) {
    btn.addEventListener('click', function () { menu.hidden ? openMenu() : closeMenu(); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); btn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 700) closeMenu(); });
  }

  /* ---------- 4. Одбројување (пример: 24 дена 08 часа 41 мин од отворање) ---------- */
  var target = Date.now() + ((24 * 24 + 8) * 60 + 41) * 60000 + 59000;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var ms = Math.max(0, target - Date.now());
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
    document.querySelectorAll('[data-cd="d"]').forEach(function (e) { e.textContent = pad(d); });
    document.querySelectorAll('[data-cd="h"]').forEach(function (e) { e.textContent = pad(h); });
    document.querySelectorAll('[data-cd="m"]').forEach(function (e) { e.textContent = pad(m); });
  }
  tick(); setInterval(tick, 1000);

  /* ---------- 5. Анимации при скролање ---------- */
  var items = document.querySelectorAll('[data-reveal]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 90 + 'ms'; io.observe(el); });
  }

  /* ---------- 6. Видеа од проекти ----------
     Стави ги видеата во assets/video/ со имињата од data-src (на пр. pokana-1.mp4).
     Ако видеото го нема, останува убавото место со копчето ▶. */
  document.querySelectorAll('video[data-src]').forEach(function (v) {
    var box = v.closest('[data-video]') || v.parentElement;
    function load() {
      v.src = v.getAttribute('data-src');
      v.addEventListener('loadeddata', function () { box.classList.add('has-video'); if (!reduceMotion) v.play().catch(function () {}); }, { once: true });
      v.addEventListener('error', function () { v.remove(); }, { once: true });
    }
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { load(); o.disconnect(); } });
      o.observe(box);
    } else load();
    
  });

  /* ---------- 7. Модали „Дознај повеќе“ ---------- */
  var lastBtn = null;
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = document.getElementById(b.getAttribute('data-open'));
      if (!d) return;
      lastBtn = b;
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      document.body.classList.add('modal-open');
    });
  });
  document.querySelectorAll('dialog.modal').forEach(function (d) {
    function close() { if (d.close) d.close(); else d.removeAttribute('open'); }
    d.addEventListener('close', function () { document.body.classList.remove('modal-open'); if (lastBtn) lastBtn.focus(); });
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
    d.querySelectorAll('[data-close]').forEach(function (c) { c.addEventListener('click', close); });
  });

  /* ---------- 8. Мени горе при скролање ---------- */
  var nav = document.querySelector('nav.top');
  function navH() { if (nav) root.style.setProperty('--navh', nav.offsetHeight + 'px'); }
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 10); }
  navH(); onScroll();
  window.addEventListener('resize', navH);
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 9. Клик било каде на картичката отвора модал ---------- */
  document.querySelectorAll('.tile').forEach(function (t) {
    var b = t.querySelector('[data-open]');
    if (!b) return;
    t.style.cursor = 'pointer';
    t.addEventListener('click', function (e) {
      if (e.target.closest('[data-open], a, button')) return;
      b.click();
    });
  });

  /* ---------- 10. Настани за Google Analytics ---------- */
  function track(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); }
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { track('open_product', { product: b.getAttribute('data-open') }); });
  });
  document.querySelectorAll('a[href*="instagram.com"]').forEach(function (a) {
    a.addEventListener('click', function () { track('click_instagram'); });
  });
  document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
    a.addEventListener('click', function () { track('click_email'); });
  });
})();

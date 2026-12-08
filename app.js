/* qrOpinia — interakcje. Strona działa bez tego pliku; skrypt tylko dodaje warstwę. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf = new Intl.NumberFormat('pl-PL');

  /* nav: cień po przewinięciu */
  var nav = $('#nav');
  var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* menu mobilne */
  var burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
    if (open) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add('is-open'); }); }
    else { menu.classList.remove('is-open'); setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 260); }
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); } });


  /* przewijanie do sekcji bez dopisywania #sekcja do adresu strony */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : document.body;
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (target !== document.body) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  });
  /* gdy ktoś wejdzie z linku z #sekcja, przewiń i wyczyść adres */
  if (location.hash && history.replaceState) {
    window.addEventListener('load', function () {
      setTimeout(function () { history.replaceState(null, '', location.pathname + location.search); }, 50);
    });
  }

  /* scroll-spy */
  var links = {};
  $$('.nav__links a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(links).forEach(function (k) { links[k].removeAttribute('aria-current'); });
        if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });

    /* jedno wejście */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* demo w hero: 3 sekundy od skanu do oceny */
  var sheet = $('#sheet'), btn = $('#demoBtn'), time = $('#sheetTime'), bar = $('#sheetBar');
  var stars = $$('.stars svg', sheet), timers = [];
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function finish() {
    clear(); sheet.dataset.state = 'done';
    stars.forEach(function (s) { s.classList.add('on'); });
    time.textContent = '3,0 s'; btn.disabled = false; btn.removeAttribute('aria-busy');
  }
  function run() {
    clear();
    if (reduce) { finish(); return; }
    btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    stars.forEach(function (s) { s.classList.remove('on'); });
    sheet.dataset.state = 'idle'; time.textContent = '0,0 s';
    void sheet.offsetWidth;
    sheet.dataset.state = 'run';
    var t0 = performance.now();
    (function tick() {
      if (sheet.dataset.state !== 'run') return;
      var t = Math.min(3, (performance.now() - t0) / 1000);
      time.textContent = t.toFixed(1).replace('.', ',') + ' s';
      if (t < 3) requestAnimationFrame(tick);
    })();
    stars.forEach(function (s, i) { at(1300 + i * 280, function () { s.classList.add('on'); }); });
    at(3000, finish);
  }
  if (btn) {
    btn.addEventListener('click', run);
    /* pierwsze odtworzenie, gdy hero jest widoczny */
    if (!reduce) { sheet.dataset.state = 'idle'; stars.forEach(function (s) { s.classList.remove('on'); }); time.textContent = '0,0 s'; at(700, run); }
    else finish();
  }

  /* przyciski pakietów i audytu ustawiają formularz */
  $$('[data-pkg]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.dataset.pkg; var input = $('.pkg input[value="' + v.charAt(0).toUpperCase() + v.slice(1) + '"]');
      if (input) input.checked = true;
    });
  });
  $$('[data-gbp]').forEach(function (a) { a.addEventListener('click', function () { $('#f-gbp').checked = true; }); });

  /* formularz: walidacja i uczciwe mailto */
  var form = $('#quote'), status = $('#status');
  function setErr(input, bad) {
    var f = input.closest('.field'); if (!f) return;
    f.classList.toggle('has-error', bad); input.setAttribute('aria-invalid', String(bad));
  }
  function check(input) {
    var v = (input.value || '').trim(), bad = false;
    if (input.type === 'checkbox') bad = input.required && !input.checked;
    else if (input.required && !v) bad = true;
    else if (input.type === 'email' && v) bad = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    else if (input.type === 'tel' && v) bad = v.replace(/\D/g, '').length < 9;
    setErr(input, bad); return !bad;
  }
  var fields = $$('#f-name, #f-venue, #f-mail, #f-tel, #f-ok');
  fields.forEach(function (i) {
    i.addEventListener('blur', function () { if (i.type !== 'checkbox') check(i); });
    i.addEventListener('input', function () { if (i.closest('.has-error')) check(i); });
    i.addEventListener('change', function () { if (i.type === 'checkbox') check(i); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = fields.map(check).every(Boolean);
    if (!ok) { var first = $('.has-error input', form); if (first) first.focus(); return; }
    var d = new FormData(form), lines = [];
    d.forEach(function (v, k) { if (String(v).trim()) lines.push(k + ': ' + v); });
    var subject = 'Wycena qrOpinia: ' + (d.get('Lokal') || '');
    var href = 'mailto:kontakt@qropinia.pl?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n') + '\n\n(Tu możesz dołączyć logo lokalu.)');
    window.location.href = href;
    status.hidden = false;
    status.innerHTML = '<strong>Wiadomość czeka w Twojej poczcie</strong>Kliknij w niej „Wyślij”. Jeśli poczta się nie otworzyła, napisz do nas bezpośrednio na <a class="link" href="mailto:kontakt@qropinia.pl">kontakt@qropinia.pl</a>.';
    status.focus && status.setAttribute('tabindex', '-1'); status.focus();
  });
})();

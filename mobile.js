/* Phone layout polish: bottom tab bar, summary-first case studies, swipeable carousels. */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width: 720px)');
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page === '') page = 'index.html';

  // 1. Bottom tab bar
  var icons = {
    Home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
    About: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    Work: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>',
    Contact: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };
  var tabs = [['Home', 'index.html'], ['About', 'about.html'], ['Work', 'work.html'], ['Contact', 'index.html#contact']];
  var bar = document.createElement('nav');
  bar.className = 'm-tabbar';
  bar.setAttribute('aria-label', 'Main');
  tabs.forEach(function (t) {
    var a = document.createElement('a');
    a.href = t[1];
    a.innerHTML = icons[t[0]] + '<span>' + t[0] + '</span>';
    var isContact = t[0] === 'Contact';
    if (!isContact && t[1] === page && location.hash !== '#contact') a.setAttribute('aria-current', 'page');
    bar.appendChild(a);
  });
  document.body.appendChild(bar);
  // Hide the bar from assistive tech on wide screens, where the top nav is used
  function syncBar() { bar.hidden = !mq.matches; }
  syncBar();

  // 2. Summary-first case studies on the work page
  var groups = [];
  Array.prototype.forEach.call(document.querySelectorAll('.project-card .card-body'), function (body) {
    var anchor = body.querySelector('.headline-impact');
    if (!anchor) return;
    var rest = [];
    var n = anchor.nextElementSibling;
    while (n) { rest.push(n); n = n.nextElementSibling; }
    if (!rest.length) return;
    var d = document.createElement('details');
    d.className = 'm-more';
    var s = document.createElement('summary');
    s.textContent = 'Read the full case study';
    d.appendChild(s);
    rest.forEach(function (el) { d.appendChild(el); });
    var close = document.createElement('div');
    close.className = 'm-close';
    close.innerHTML = '<button type="button">Collapse case study</button>';
    close.querySelector('button').addEventListener('click', function () {
      d.open = false;
      var card = body.closest('.project-card');
      if (card) card.scrollIntoView({ block: 'start' });
      s.focus({ preventScroll: true });
    });
    d.appendChild(close);
    body.appendChild(d);
    d.addEventListener('toggle', function () {
      s.textContent = d.open ? 'Hide full case study' : 'Read the full case study';
      if (d.open) window.dispatchEvent(new Event('scroll'));
    });
    groups.push(d);
  });
  function syncDetails() {
    groups.forEach(function (d) { if (!mq.matches) d.open = true; else if (!d.dataset.touched) d.open = false; });
  }
  groups.forEach(function (d) { d.querySelector('summary').addEventListener('click', function () { d.dataset.touched = '1'; }); });
  syncDetails();
  // A link to something inside a closed case study opens it
  function openForHash() {
    if (!location.hash) return;
    var t = document.querySelector(location.hash);
    if (!t) return;
    var d = t.closest && t.closest('details.m-more');
    if (d && !d.open) { d.open = true; t.scrollIntoView({ block: 'start' }); }
  }
  window.addEventListener('hashchange', openForHash);
  openForHash();

  if (mq.addEventListener) mq.addEventListener('change', function () { syncBar(); syncDetails(); });

  // 3. Swipe between screenshots
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(document.querySelectorAll('[data-carousel]'), function (c) {
    var hint = document.createElement('p');
    hint.className = 'shot-swipe-hint';
    hint.textContent = 'Swipe to see more screens';
    var controls = c.querySelector('.shot-controls');
    if (controls) c.insertBefore(hint, controls);
    var x0 = null, y0 = null;
    c.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    c.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      var btn = c.querySelector(dx < 0 ? '[data-next]' : '[data-prev]');
      if (btn) btn.click();
      if (!reduce) {
        var cur = c.querySelector('.shot-stage:not([hidden])');
        if (cur) {
          cur.classList.remove('m-slide-next', 'm-slide-prev'); void cur.offsetWidth;
          cur.classList.add(dx < 0 ? 'm-slide-next' : 'm-slide-prev');
        }
      }
    }, { passive: true });
  });
})();

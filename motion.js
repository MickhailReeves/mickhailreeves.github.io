/* Motion system, inspired by Samsung One UI motion principles (see motion.css). */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vh = function () { return window.innerHeight || document.documentElement.clientHeight; };

  // 1. Extra reveal targets
  var extra = document.querySelectorAll('.preview-card, .mo-fig, .project-card .card-section, .addl-work-card');
  Array.prototype.forEach.call(extra, function (el) {
    if (el.classList.contains('fade-in') || el.closest('.fade-in-skip')) return;
    el.classList.add('m-in');
  });

  // 2. Stagger children in grouped containers
  var groups = document.querySelectorAll('.findings-list, .impact-row, .preview-grid, .mo-grid, .tag-list, .research-scale, .methodology-grid');
  Array.prototype.forEach.call(groups, function (g) {
    Array.prototype.forEach.call(g.children, function (c, i) {
      if (c.classList.contains('fade-in') || c.classList.contains('m-in')) {
        c.style.transitionDelay = Math.min(i, 6) * 0.07 + 's';
      }
    });
  });

  // 3. Reveal on scroll, plus a sweep so skipped elements never stay hidden
  function reveal(el) {
    if (el.classList.contains('m-in')) el.classList.add('m-on');
    if (el.classList.contains('fade-in')) el.classList.add('visible');
  }
  var targets = document.querySelectorAll('.m-in');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    Array.prototype.forEach.call(targets, function (t) { io.observe(t); });
  } else {
    Array.prototype.forEach.call(targets, reveal);
  }

  // 4. Numbers count up when they arrive
  var nums = [];
  function fmt(it, v) { return v.toFixed(it.dec) + it.suffix; }
  if (!reduce && 'IntersectionObserver' in window) {
    var re = /^(\d+(?:\.\d+)?)(%|\/\d+|\+)?$/;
    Array.prototype.forEach.call(document.querySelectorAll('.impact-pct, .stat-num'), function (el) {
      var m = re.exec(el.textContent.trim());
      if (!m) return;
      var dec = (m[1].split('.')[1] || '').length;
      var item = { el: el, end: parseFloat(m[1]), dec: dec, suffix: m[2] || '', done: false };
      if (el.getBoundingClientRect().top > vh()) el.textContent = (0).toFixed(dec) + item.suffix;
      nums.push(item);
    });
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var it = nums.filter(function (n) { return n.el === e.target; })[0];
        if (!it || it.done) return;
        it.done = true; nio.unobserve(e.target);
        var t0 = performance.now(), dur = 1100;
        (function tick(now) {
          var p = Math.min((now - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 4);
          it.el.textContent = (it.end * eased).toFixed(it.dec) + it.suffix;
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { nio.observe(n.el); });
  }

  function sweep() {
    document.querySelectorAll('.m-in:not(.m-on), .fade-in:not(.visible)').forEach(function (el) {
      if (el.getBoundingClientRect().top < vh() * 0.98) reveal(el);
    });
    nums.forEach(function (it) {
      if (!it.done && it.el.getBoundingClientRect().bottom < 0) { it.done = true; it.el.textContent = fmt(it, it.end); }
    });
  }
  var sweepT;
  window.addEventListener('scroll', function () { clearTimeout(sweepT); sweepT = setTimeout(sweep, 140); }, { passive: true });
  window.addEventListener('load', function () { setTimeout(sweep, 300); });
  setTimeout(sweep, 3500);

  // 5. Jump list: one highlight that slides to the project you are on
  var list = document.querySelector('.project-index ol');
  var cards = [], links = [];
  if (list) {
    links = Array.prototype.slice.call(list.querySelectorAll('a[href^="#case-"]'));
    cards = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var pill = document.createElement('span');
    pill.className = 'pi-pill'; pill.setAttribute('aria-hidden', 'true');
    list.insertBefore(pill, list.firstChild);
    var cur = -2;
    var place = function () {
      var idx = -1, line = vh() * 0.4;
      cards.forEach(function (c, i) { if (c && c.getBoundingClientRect().top <= line) idx = i; });
      if (idx === cur) return; cur = idx;
      links.forEach(function (a, i) { if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (idx < 0) { pill.classList.remove('on'); return; }
      var li = links[idx].closest('li') || links[idx];
      pill.style.height = li.offsetHeight + 'px';
      pill.style.transform = 'translateY(' + li.offsetTop + 'px)';
      pill.classList.add('on');
      var box = list.closest('.project-index');
      if (box && box.scrollHeight > box.clientHeight + 4) {
        var t = li.getBoundingClientRect().top - box.getBoundingClientRect().top;
        if (t < 40 || t + li.offsetHeight > box.clientHeight - 20) box.scrollTop += t - 60;
      }
    };
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { place(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', function () { cur = -2; place(); });
    window.addEventListener('load', function () { cur = -2; place(); });
    place();
  }

  // 6. Arrival: the project you jumped to answers back
  function arrive(card) {
    if (reduce || !card) return;
    card.classList.remove('m-arrive'); void card.offsetWidth; card.classList.add('m-arrive');
    setTimeout(function () { card.classList.remove('m-arrive'); }, 1300);
  }
  links.forEach(function (a, i) {
    a.addEventListener('click', function () { setTimeout(function () { arrive(cards[i]); }, 220); });
  });
  if (/^#case-/.test(location.hash)) {
    var dl = document.querySelector(location.hash);
    window.addEventListener('load', function () { setTimeout(function () { arrive(dl); }, 700); });
  }
})();

// Free guides: shared behaviour (reveal, TOC highlight, reading bar, copy buttons, quizzes, progress).
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.LEARN = { reduce: reduce };

  // ----- language: English or Bangla, remembered per browser -----
  var langCbs = [];
  function getLang() { return doc.getAttribute('data-lang') === 'bn' ? 'bn' : 'en'; }
  function setLang(l, save) {
    doc.setAttribute('data-lang', l);
    doc.setAttribute('lang', l === 'bn' ? 'bn' : 'en');
    if (save) { try { localStorage.setItem('learn:lang', l); } catch (e) {} }
    [].slice.call(document.querySelectorAll('[data-lang-btn]')).forEach(function (b) {
      b.textContent = l === 'bn' ? 'English' : 'বাংলা';
      b.setAttribute('aria-label', l === 'bn' ? 'Switch to English' : 'বাংলায় পড়ুন');
    });
    langCbs.forEach(function (f) { try { f(l); } catch (e) {} });
  }
  var saved = null;
  try { saved = localStorage.getItem('learn:lang'); } catch (e) {}
  if (!saved && /^bn/i.test(navigator.language || '')) saved = 'bn';
  window.LEARN.lang = getLang;
  window.LEARN.T = function (en, bn) { return getLang() === 'bn' && bn != null ? bn : en; };
  window.LEARN.onLang = function (f) { langCbs.push(f); };
  window.LEARN.setLang = setLang;
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-lang-btn]')) setLang(getLang() === 'bn' ? 'en' : 'bn', true);
  });
  setLang(saved === 'bn' ? 'bn' : 'en', false);

  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }
  window.LEARN.store = store;

  // reveal on scroll
  var reveals = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  // reading progress + TOC highlight
  var bar = document.querySelector('.progress-bar');
  var tocLinks = [].slice.call(document.querySelectorAll('.toc a[href^="#"]'));
  var secs = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  function onScroll() {
    var h = doc.scrollHeight - doc.clientHeight;
    if (bar) bar.style.width = (h > 0 ? (doc.scrollTop / h) * 100 : 0) + '%';
    var cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 140) cur = i; });
    tocLinks.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // copy buttons on code blocks
  [].slice.call(document.querySelectorAll('figure.code')).forEach(function (fig) {
    var pre = fig.querySelector('pre');
    if (!pre) return;
    var b = document.createElement('button');
    b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy';
    b.addEventListener('click', function () {
      var text = pre.innerText;
      var bn = function () { return document.documentElement.getAttribute('data-lang') === 'bn'; };
      var done = function () { b.textContent = bn() ? 'কপি হয়েছে' : 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { b.textContent = bn() ? 'সিলেক্ট করে কপি করুন' : 'Select and copy'; });
      else b.textContent = bn() ? 'সিলেক্ট করে কপি করুন' : 'Select and copy';
    });
    fig.appendChild(b);
  });

  // quizzes: <div class="q" data-answer="1"> with radio inputs in order
  [].slice.call(document.querySelectorAll('.quiz .q')).forEach(function (q, qi) {
    var ans = Number(q.getAttribute('data-answer'));
    var labels = [].slice.call(q.querySelectorAll('label'));
    labels.forEach(function (l, i) {
      var input = l.querySelector('input');
      if (!input) return;
      input.name = 'q' + qi;
      input.addEventListener('change', function () {
        labels.forEach(function (x) { x.classList.remove('right', 'wrong'); });
        l.classList.add(i === ans ? 'right' : 'wrong');
        if (i !== ans) labels[ans].classList.add('right');
        q.classList.add('done');
        var old = q.querySelector('.cheer'); if (old) old.remove();
        var c = document.createElement('span');
        var bn = getLang() === 'bn';
        var good = bn ? ['দারুণ!', 'একদম ঠিক!', 'বাহ, পারফেক্ট!', 'জিতে গেলেন!'] : ['Nice one!', 'Spot on.', 'Exactly right.', 'You got it!', 'Sharp.'];
        var meh = bn ? ['কাছাকাছি! আসল কথাটা হলো:', 'উঁহু, তবে এভাবেই শেখা হয়:', 'একটু প্যাঁচানো ছিল:'] : ['Close. Here\'s the catch:', 'Not quite, and that\'s how we learn:', 'Tricky one:'];
        c.className = 'cheer' + (i === ans ? '' : ' no');
        c.textContent = i === ans ? good[Math.floor(Math.random() * good.length)] : meh[Math.floor(Math.random() * meh.length)];
        q.querySelector('.qt').appendChild(c);
        scoreQuiz();
      });
    });
  });
  langCbs.push(function () { scoreQuiz(true); });
  function scoreQuiz() {
    var out = document.querySelector('[data-quiz-score]');
    if (!out) return;
    var qs = [].slice.call(document.querySelectorAll('.quiz .q'));
    var done = qs.filter(function (q) { return q.classList.contains('done'); });
    var right = done.filter(function (q) { var l = q.querySelectorAll('label')[Number(q.getAttribute('data-answer'))]; return l && l.querySelector('input').checked; });
    var bnq = getLang() === 'bn';
    out.textContent = bnq ? (qs.length + 'টার মধ্যে ' + right.length + 'টা ঠিক' + (done.length < qs.length ? ' (এখন পর্যন্ত)' : '')) : (right.length + ' of ' + qs.length + ' right' + (done.length < qs.length ? ' so far' : ''));
    if (done.length === qs.length && !out.getAttribute('data-shown')) {
      out.setAttribute('data-shown', '1');
      var msg = right.length === qs.length ? (bnq ? 'ফুল মার্কস! এখন আপনি অন্যকে শেখাতে পারবেন।' : 'Perfect score. You could teach this now.') : right.length >= qs.length - 1 ? (bnq ? 'চমৎকার! যেটা ভুল হলো সেটা আরেকবার পড়ে নিন, ব্যস।' : 'Strong result. Re-read the one you missed and it\'s yours.') : (bnq ? 'ভালো শুরু। ভুলগুলোর অংশ আরেকবার পড়ে আবার চেষ্টা করুন।' : 'Good start. Go back to the sections behind the misses, then try again.');
      var big = document.createElement('span');
      big.className = 'score-big'; big.textContent = msg;
      out.after(big);
      if (right.length >= qs.length - 1) confetti();
    }
  }
  function confetti() {
    if (reduce) return;
    var box = document.createElement('div');
    box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    var cols = ['#6EE7B7', '#7DD3FC', '#F9C784', '#C4B5FD', '#FDA4AF'];
    for (var i = 0; i < 70; i++) {
      var p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = cols[i % cols.length];
      p.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      p.style.animationDelay = Math.random() * 0.6 + 's';
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 3400);
  }
  window.LEARN.confetti = confetti;

  // mark guide as finished
  var slug = document.body.getAttribute('data-guide');
  var doneBtn = document.querySelector('[data-mark-done]');
  if (slug && doneBtn) {
    var key = 'learn:done:' + slug;
    var paint = function () {
      var on = store(key) === '1';
      doneBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var bnd = getLang() === 'bn';
      doneBtn.textContent = on ? (bnd ? '✓ শেষ করেছি' : '✓ Marked as finished') : (bnd ? 'গাইডটা শেষ করেছি' : 'Mark this guide as finished');
    };
    doneBtn.addEventListener('click', function () { store(key, store(key) === '1' ? '0' : '1'); paint(); });
    paint();
    langCbs.push(paint);
  }

  // hub: show finished guides
  [].slice.call(document.querySelectorAll('[data-guide-card]')).forEach(function (card) {
    if (store('learn:done:' + card.getAttribute('data-guide-card')) === '1') card.classList.add('finished');
  });
})();

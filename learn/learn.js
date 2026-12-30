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
  // a page built for one language (such as /bn/) opens in it, whatever was chosen before
  var pageLang = doc.getAttribute('data-default-lang');
  setLang(pageLang === 'bn' || pageLang === 'en' ? pageLang : (saved === 'bn' ? 'bn' : 'en'), false);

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
  scoreQuiz(); // show the score line in the page's language from the start
  function scoreQuiz() {
    var out = document.querySelector('[data-quiz-score]');
    if (!out) return;
    var qs = [].slice.call(document.querySelectorAll('.quiz .q'));
    var done = qs.filter(function (q) { return q.classList.contains('done'); });
    var right = done.filter(function (q) { var l = q.querySelectorAll('label')[Number(q.getAttribute('data-answer'))]; return l && l.querySelector('input').checked; });
    var bnq = getLang() === 'bn';
    var bd = function (n) { return String(n).replace(/[0-9]/g, function (x) { return '০১২৩৪৫৬৭৮৯'[x]; }); };
    out.textContent = bnq ? (bd(qs.length) + 'টার মধ্যে ' + bd(right.length) + 'টা ঠিক' + (done.length < qs.length ? ' (এখন পর্যন্ত)' : '')) : (right.length + ' of ' + qs.length + ' right' + (done.length < qs.length ? ' so far' : ''));
    var big = out.parentNode.querySelector('.score-big');
    if (done.length < qs.length) { if (big) big.remove(); return; }
    var msg = right.length === qs.length ? (bnq ? 'ফুল মার্কস! এখন আপনি অন্যকে শেখাতে পারবেন।' : 'Perfect score. You could teach this now.') : right.length >= qs.length - 1 ? (bnq ? 'চমৎকার! যেটা ভুল হলো সেটা আরেকবার পড়ে নিন, ব্যস।' : 'Strong result. Re-read the one you missed and it\'s yours.') : (bnq ? 'ভালো শুরু। যেগুলো ভুল হয়েছে, সেই অংশগুলো আরেকবার পড়ে আবার চেষ্টা করুন।' : 'Good start. Go back to the sections behind the misses, then try again.');
    if (!big) { big = document.createElement('span'); big.className = 'score-big'; out.after(big); }
    big.textContent = msg;
    // confetti once per page, the first time the score is high
    if (right.length >= qs.length - 1 && !out.getAttribute('data-confetti')) { out.setAttribute('data-confetti', '1'); confetti(); }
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


  // ===== widget kit =====
  var T = window.LEARN.T;
  var bnNum = function (n) { return getLang() === 'bn' ? String(n).replace(/[0-9]/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }) : String(n); };
  window.LEARN.bnNum = bnNum;
  var NAV = '<button class="b" type="button" data-k="prev"><span lang="en">← Back</span><span lang="bn">← পেছনে</span></button>' +
    '<button class="b pri" type="button" data-k="next"><span lang="en">Next →</span><span lang="bn">পরের ধাপ →</span></button>';

  // sorter game: .sorter > .sort-b (bucket buttons) + .sort-item[data-ans] > .si-q + .si-why
  [].slice.call(document.querySelectorAll('[data-sorter]')).forEach(function (box) {
    var tpl = box.querySelector('.sort-b'), items = [].slice.call(box.querySelectorAll('.sort-item'));
    var score = box.querySelector('[data-sort-score]'), right = 0, answered = 0;
    items.forEach(function (it) {
      var wrap = document.createElement('div'); wrap.className = 'si-btns';
      wrap.innerHTML = tpl.innerHTML;
      it.querySelector('.si-q').after(wrap);
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b || it.classList.contains('done')) return;
        var ans = it.getAttribute('data-ans').split(','), pick = b.getAttribute('data-b'), ok = ans.indexOf(pick) >= 0;
        [].slice.call(wrap.querySelectorAll('button')).forEach(function (x) { x.disabled = true; if (ans.indexOf(x.getAttribute('data-b')) >= 0) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        it.classList.add('done', ok ? 'ok' : 'no');
        answered++; if (ok) right++;
        paint();
        if (answered === items.length && right === items.length) confetti();
      });
    });
    function paint() {
      if (!score) return;
      var done = answered === items.length;
      score.textContent = T(right + ' of ' + items.length + ' right' + (done ? (right === items.length ? ' · perfect! 🎉' : ' · nice try') : ''),
        bnNum(items.length) + 'টার মধ্যে ' + bnNum(right) + 'টা ঠিক' + (done ? (right === items.length ? ' · একদম পারফেক্ট! 🎉' : ' · ভালো চেষ্টা') : ''));
    }
    paint(); langCbs.push(paint);
  });

  // stepper: .stepper[data-stepper] > .stp (one shown at a time). data-onstep fires an event for custom scenes.
  [].slice.call(document.querySelectorAll('[data-stepper]')).forEach(function (box) {
    var steps = [].slice.call(box.querySelectorAll(':scope > .stp')), i = 0, timer = null;
    var ctl = document.createElement('div'); ctl.className = 'st-ctl';
    ctl.innerHTML = NAV + '<button class="b" type="button" data-k="play"><span lang="en">▶ Play</span><span lang="bn">▶ চালাও</span></button><span class="st-dots">' + steps.map(function () { return '<i></i>'; }).join('') + '</span>';
    box.appendChild(ctl);
    var count = box.querySelector('[data-st-count]');
    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      [].slice.call(ctl.querySelectorAll('.st-dots i')).forEach(function (d, k) { d.className = k === i ? 'on' : (k < i ? 'past' : ''); });
      if (count) count.textContent = T('step ' + (i + 1) + ' of ' + steps.length, bnNum(steps.length) + 'টার মধ্যে ' + bnNum(i + 1) + ' নম্বর');
      box.dispatchEvent(new CustomEvent('step', { detail: i }));
    }
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (timer) { clearInterval(timer); timer = null; }
      if (k === 'next') show(i + 1 >= steps.length ? 0 : i + 1);
      if (k === 'prev') show(i - 1);
      if (k === 'play') { show(0); timer = setInterval(function () { if (i >= steps.length - 1) { clearInterval(timer); timer = null; } else show(i + 1); }, reduce ? 60 : 2800); }
    });
    box.LEARNshow = show;
    show(0); langCbs.push(function () { show(i); });
  });

  // flip cards
  document.addEventListener('click', function (e) {
    var f = e.target.closest('.flip'); if (!f) return;
    f.classList.toggle('on'); f.setAttribute('aria-pressed', f.classList.contains('on') ? 'true' : 'false');
  });
  [].slice.call(document.querySelectorAll('.flip')).forEach(function (f) { f.setAttribute('aria-pressed', 'false'); });

  // code walkthrough: .walk[data-walk] > figure.code + ol.walk-steps > li[data-lines="3-5,9"]
  [].slice.call(document.querySelectorAll('[data-walk]')).forEach(function (box) {
    var code = box.querySelector('pre code'), lis = [].slice.call(box.querySelectorAll('.walk-steps li')), i = 0;
    if (!code || !lis.length) return;
    code.innerHTML = code.innerHTML.split('\n').map(function (l) { return '<span class="ln">' + (l || ' ') + '</span>'; }).join('');
    var lines = [].slice.call(code.querySelectorAll('.ln')), pre = box.querySelector('pre');
    var ctl = document.createElement('div'); ctl.className = 'st-ctl';
    ctl.innerHTML = NAV + '<span class="hint" data-w-count></span><span class="st-dots">' + lis.map(function () { return '<i></i>'; }).join('') + '</span>';
    box.querySelector('.walk-steps').after(ctl);
    function parse(r) { var out = []; r.split(',').forEach(function (p) { var a = p.split('-').map(Number); for (var n = a[0]; n <= (a[1] || a[0]); n++) out.push(n - 1); }); return out; }
    function show(n) {
      i = Math.max(0, Math.min(lis.length - 1, n));
      box.classList.add('active');
      var hl = parse(lis[i].getAttribute('data-lines'));
      lines.forEach(function (l, k) { l.classList.toggle('hl', hl.indexOf(k) >= 0); });
      lis.forEach(function (l, k) { l.classList.toggle('on', k === i); });
      [].slice.call(ctl.querySelectorAll('.st-dots i')).forEach(function (d, k) { d.className = k === i ? 'on' : (k < i ? 'past' : ''); });
      ctl.querySelector('[data-w-count]').textContent = T((i + 1) + ' / ' + lis.length, bnNum(i + 1) + ' / ' + bnNum(lis.length));
      var first = lines[hl[0]];
      if (first && pre) { var top = first.offsetTop - pre.clientHeight / 3; pre.scrollTop = top > 0 ? top : 0; }
    }
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      show(b.getAttribute('data-k') === 'next' ? (i + 1 >= lis.length ? 0 : i + 1) : i - 1);
    });
    show(0); langCbs.push(function () { show(i); });
  });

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
  // The two interview guides keep their own per-topic progress, so count their learned topics.
  var topicGuides = { 'flutter-interview': ['flutter-prep-progress-v1', 19], 'android-kotlin-interview': ['kotlin-prep-progress-v1', 19] };
  [].slice.call(document.querySelectorAll('[data-guide-card]')).forEach(function (card) {
    var slug = card.getAttribute('data-guide-card'), fin = store('learn:done:' + slug) === '1', tg = topicGuides[slug];
    if (tg) {
      var prog = {};
      try { prog = JSON.parse(store(tg[0]) || '{}') || {}; } catch (e) { prog = {}; }
      fin = Object.keys(prog).filter(function (k) { return prog[k]; }).length >= tg[1];
    }
    card.classList.toggle('finished', fin);
  });
})();

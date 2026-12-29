// Interactive visuals for the Flutter and Android interview guides: one per topic.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var guide = document.body.getAttribute('data-viz');
  // ---------- language: English or Bangla, shared with the other guides ----------
  var doc = document.documentElement;
  function L(en, bn) { return '<span lang="en">' + en + '</span><span lang="bn">' + bn + '</span>'; }
  function bd(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[d]; }); }
  function setLang(l, save) {
    doc.setAttribute('data-lang', l); doc.setAttribute('lang', l);
    if (save) { try { localStorage.setItem('learn:lang', l); } catch (e) {} }
    [].slice.call(document.querySelectorAll('[data-lang-btn]')).forEach(function (b) {
      b.textContent = l === 'bn' ? 'English' : 'বাংলা';
      b.setAttribute('aria-label', l === 'bn' ? 'Switch to English' : 'বাংলায় পড়ুন');
    });
    [].slice.call(document.querySelectorAll('option[data-bn]')).forEach(function (o) { o.textContent = o.getAttribute(l === 'bn' ? 'data-bn' : 'data-en'); });
  }
  var saved = null;
  try { saved = localStorage.getItem('learn:lang'); } catch (e) {}
  if (!saved && /^bn/i.test(navigator.language || '')) saved = 'bn';
  document.addEventListener('click', function (e) { if (e.target.closest('[data-lang-btn]')) setLang(doc.getAttribute('data-lang') === 'bn' ? 'en' : 'bn', true); });
  setLang(saved === 'bn' ? 'bn' : 'en', false);
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function box(title, inner, score) { return '<div class="vz-h"><span class="lv">' + title + '</span>' + (score ? '<span class="sc" data-sc></span>' : '') + '</div>' + inner; }

  // ---------- generic builders ----------
  function stepper(title, steps) {
    return {
      html: box(title, steps.map(function (s) { return '<div class="stp"><h4>' + s[0] + '</h4>' + s[1] + '</div>'; }).join('') +
        '<div class="row"><button class="vb" type="button" data-s="b">' + L('← Back', '← পেছনে') + '</button><button class="vb pri" type="button" data-s="n">' + L('Next →', 'পরের ধাপ →') + '</button><button class="vb" type="button" data-s="p">' + L('▶ Play', '▶ চালান') + '</button><span class="vhint" data-cnt></span><span class="dots">' + steps.map(function () { return '<i></i>'; }).join('') + '</span></div>'),
      init: function (el) {
        var st = [].slice.call(el.querySelectorAll('.stp')), i = 0, t = null;
        function show(n) {
          i = Math.max(0, Math.min(st.length - 1, n));
          st.forEach(function (s, k) { s.classList.toggle('on', k === i); });
          [].slice.call(el.querySelectorAll('.dots i')).forEach(function (d, k) { d.className = k === i ? 'on' : (k < i ? 'past' : ''); });
          el.querySelector('[data-cnt]').innerHTML = L('step ' + (i + 1) + ' of ' + st.length, 'ধাপ ' + bd(i + 1) + ' / ' + bd(st.length));
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-s]'); if (!b) return;
          if (t) { clearInterval(t); t = null; }
          var k = b.getAttribute('data-s');
          if (k === 'n') show(i + 1 >= st.length ? 0 : i + 1);
          if (k === 'b') show(i - 1);
          if (k === 'p') { show(0); t = setInterval(function () { if (i >= st.length - 1) { clearInterval(t); t = null; } else show(i + 1); }, reduce ? 50 : 2600); }
        });
        show(0);
      }
    };
  }
  function sorter(title, buckets, items) {
    return {
      html: box(title, items.map(function (it) {
        return '<div class="it" data-a="' + it[0] + '"><p class="vq">' + it[1] + '</p><div class="bk">' + buckets.map(function (b, k) { return '<button type="button" data-b="' + k + '">' + b + '</button>'; }).join('') + '</div><p class="vwhy">' + it[2] + '</p></div>';
      }).join(''), true),
      init: function (el) {
        var n = items.length, right = 0, done = 0, sc = el.querySelector('[data-sc]');
        function paint() { sc.innerHTML = L(right + ' of ' + n + ' right' + (done === n ? (right === n ? ' · perfect! 🎉' : ' · nice try') : ''), bd(n) + 'টার মধ্যে ' + bd(right) + 'টা ঠিক' + (done === n ? (right === n ? ' · দারুণ! 🎉' : ' · ভালো চেষ্টা') : '')); }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-b]'); if (!b) return;
          var it = b.closest('.it'); if (it.classList.contains('vdone')) return;
          var ans = it.getAttribute('data-a').split(','), ok = ans.indexOf(b.getAttribute('data-b')) >= 0;
          [].slice.call(it.querySelectorAll('[data-b]')).forEach(function (x) { x.disabled = true; if (ans.indexOf(x.getAttribute('data-b')) >= 0) x.classList.add('vright'); });
          if (!ok) b.classList.add('vwrong');
          it.classList.add('vdone', ok ? 'ok' : 'no'); done++; if (ok) right++; paint();
        });
        paint();
      }
    };
  }
  function flips(title, cards) {
    return {
      html: box(title, '<div class="flips">' + cards.map(function (c) {
        return '<button class="flip" type="button" aria-pressed="false"><span class="fin"><span class="ff"><span class="ic">' + c[0] + '</span><b>' + c[1] + '</b><small>' + L('tap to flip', 'উল্টাতে ট্যাপ করুন') + '</small></span><span class="fb">' + c[2] + '</span></span></button>';
      }).join('') + '</div>'),
      init: function (el) {
        el.addEventListener('click', function (e) { var f = e.target.closest('.flip'); if (!f) return; f.classList.toggle('on'); f.setAttribute('aria-pressed', f.classList.contains('on') ? 'true' : 'false'); });
      }
    };
  }
  function chips(list, cls) { return '<div class="chips">' + list.map(function (c, k) { return '<span class="chip ' + ((cls && cls[k]) || '') + '">' + c + '</span>'; }).join('') + '</div>'; }
  function pills(list, on) { return chips(list, list.map(function (_, k) { return k === on ? 'on' : (k < on ? 'ok' : ''); })); }
  function scene(l, r, pk) { return '<div class="scene"><div class="actor"><div class="ic ' + (pk && pk.lg ? 'glow' : '') + '">' + l[0] + '</div>' + l[1] + '</div><div class="wire">' + (pk ? '<span class="pkt ' + pk.d + '">' + pk.t + '</span>' : '') + '</div><div class="actor"><div class="ic ' + (pk && pk.rg ? 'glow' : '') + '">' + r[0] + '</div>' + r[1] + '</div></div>'; }
  function cols(defs) { return '<div class="cols">' + defs.map(function (c) { return '<div class="col' + (c[2] ? ' hl' : '') + '"><b>' + c[0] + '</b>' + c[1] + '</div>'; }).join('') + '</div>'; }

  function rounds(stack) {
    var R = [L('screening', 'স্ক্রিনিং'), L('technical', 'টেকনিক্যাল'), L('coding', 'কোডিং'), L('system design', 'system design')];
    return stepper(L('your interview day, round by round', 'ইন্টারভিউয়ের দিন, এক রাউন্ড করে'), [
      [L('📞 1. Screening call', '📞 ১. স্ক্রিনিং কল'), L('<p>About 30 minutes. Who you are, what you built, why this job. Have a two-minute story ready about your best project.</p>', '<p>প্রায় ৩০ মিনিট। আপনি কে, কী বানিয়েছেন, এই চাকরিটা কেন চান। নিজের সেরা প্রজেক্ট নিয়ে দুই মিনিটের একটা গল্প তৈরি রাখুন।</p>') + pills(R, 0)],
      [L('🧠 2. Technical round', '🧠 ২. টেকনিক্যাল রাউন্ড'), L('<p>Concept questions on ' + stack[0] + '. Answer with a definition, a tiny example and a trade-off.</p>', '<p>' + stack[1] + ' এর ধারণা নিয়ে প্রশ্ন। উত্তর দিন এভাবে: সংজ্ঞা, ছোট্ট একটা উদাহরণ, আর একটা trade-off।</p>') + pills(R, 1)],
      [L('⌨️ 3. Coding round', '⌨️ ৩. কোডিং রাউন্ড'), L('<p>Build a small screen or solve a problem while talking out loud. Clear thinking beats a perfect answer.</p>', '<p>জোরে জোরে ভাবতে ভাবতে ছোট একটা স্ক্রিন বানান বা একটা সমস্যার সমাধান করুন। নিখুঁত উত্তরের চেয়ে পরিষ্কার চিন্তা বেশি নম্বর আনে।</p>') + pills(R, 2)],
      [L('🏗️ 4. System design (senior roles)', '🏗️ ৪. System design (সিনিয়র পদে)'), L('<p>Design a whole app, like a chat or an offline POS. Ask questions first, then draw layers and data flow.</p>', '<p>পুরো একটা অ্যাপ ডিজাইন করতে হয়, যেমন চ্যাট বা অফলাইন POS। আগে প্রশ্ন করুন, তারপর layer আর ডেটা কোন পথে যায় তা এঁকে দেখান।</p>') + pills(R, 3)]
    ]);
  }
  function layers(names) {
    var notes = [L('The user taps a button. The screen only sends an event; it never talks to the network.', 'ইউজার একটা বাটনে ট্যাপ করলেন। স্ক্রিন শুধু একটা event পাঠায়, নেটওয়ার্কের সাথে কখনো সরাসরি কথা বলে না।'), L('The ViewModel decides what happens and holds the screen state.', 'কী হবে তা ঠিক করে ViewModel, আর স্ক্রিনের state ও সে-ই ধরে রাখে।'), L('The repository is the one place that knows where data lives.', 'ডেটা কোথায় থাকে, তা জানে শুধু একটা জায়গা: repository।'), L('It reads the local database first, so the screen shows something instantly…', 'সে আগে লোকাল database পড়ে, তাই স্ক্রিনে সাথে সাথে কিছু একটা দেখা যায়…'), L('…then asks the API for fresh data and saves it locally.', '…তারপর API থেকে নতুন ডেটা চেয়ে এনে লোকালি সেভ করে।'), L('The new data flows back up. The screen redraws. Each layer only knows the one below it.', 'নতুন ডেটা আবার উপরে উঠে আসে, স্ক্রিন নতুন করে আঁকা হয়। প্রতিটা layer শুধু তার ঠিক নিচের layer টাকে চেনে।')];
    return stepper(L('follow one tap through the layers', 'একটা ট্যাপের পিছু নিন, layer থেকে layer এ'), notes.map(function (n, k) {
      var hl = [0, 1, 2, 3, 3, 0][k], hl2 = k === 4 ? 4 : -1;
      return [[L('1. Tap', '১. ট্যাপ'), L('2. Decide', '২. সিদ্ধান্ত'), L('3. Ask the repository', '৩. repository কে জিজ্ঞেস'), L('4. Local first', '৪. আগে লোকাল'), L('5. Then the network', '৫. তারপর নেটওয়ার্ক'), L('6. Back up to the screen', '৬. আবার স্ক্রিনে')][k],
        '<p>' + n + '</p>' + cols(names.map(function (nm, j) { return [nm[0], '<span class="vhint">' + nm[1] + '</span>', j === hl || j === hl2]; }))];
    }));
  }
  function backstack(screens) {
    return {
      html: box(L('the back stack: push and pop', 'back stack: push আর pop'), '<div class="vstack" data-st></div><div class="row"><button class="vb pri" type="button" data-n="push">' + L('Push next screen', 'পরের স্ক্রিন push করুন') + '</button><button class="vb" type="button" data-n="pop">' + L('← Back (pop)', '← পেছনে (pop)') + '</button><button class="vb" type="button" data-n="replace">' + L('Replace top', 'উপরেরটা replace করুন') + '</button><button class="vb" type="button" data-n="clear">' + L('Log out (clear stack)', 'লগ আউট (stack খালি)') + '</button></div><p class="cap" data-c></p>'),
      init: function (el) {
        var st = [screens[0]], i = 1, msg = L('Push screens on, pop them off. The top card is what the user sees.', 'স্ক্রিন push করে উপরে চাপান, pop করে সরান। সবার উপরের কার্ডটাই ইউজার দেখেন।');
        function paint() {
          el.querySelector('[data-st]').innerHTML = st.map(function (s, k) { return '<div class="card' + (k === st.length - 1 ? ' top' : '') + '">' + s + '</div>'; }).join('');
          el.querySelector('[data-c]').innerHTML = msg;
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-n]'); if (!b) return;
          var k = b.getAttribute('data-n');
          if (k === 'push') { if (st.length >= 5) { msg = L('Deep enough! Real apps rarely need more.', 'যথেষ্ট গভীর! আসল অ্যাপে এর বেশি খুব কমই লাগে।'); } else { st.push(screens[i % screens.length]); i++; msg = L('Pushed. The old screen is still alive underneath, keeping its state.', 'Push হলো। পুরনো স্ক্রিনটা নিচে এখনো বেঁচে আছে, তার state সহ।'); } }
          if (k === 'pop') { if (st.length > 1) { st.pop(); msg = L('Popped. The screen below comes back exactly as it was.', 'Pop হলো। নিচের স্ক্রিনটা ঠিক যেমন ছিল তেমনই ফিরে এল।'); } else msg = L('Only one screen left: back would leave the app.', 'আর একটাই স্ক্রিন বাকি: এখন back চাপলে অ্যাপ থেকেই বের হয়ে যাবেন।'); }
          if (k === 'replace') { st[st.length - 1] = screens[i % screens.length]; i++; msg = L('Replaced. Back won’t return to the old screen, handy after a login.', 'Replace হলো। Back চাপলে আর পুরনো স্ক্রিনে ফিরবে না, লগইনের পরে এটা খুব কাজের।'); }
          if (k === 'clear') { st = [L('🔐 Login', '🔐 লগইন')]; msg = L('Cleared. After log out, back must not reveal private screens.', 'খালি হলো। লগ আউটের পরে back চাপলে কোনো প্রাইভেট স্ক্রিন যেন দেখা না যায়।'); }
          paint();
        });
        paint();
      }
    };
  }
  function lazyList(eager, lazy) {
    return {
      html: box(L('how many rows get built?', 'কয়টা row তৈরি হয়?'), '<label class="f">' + L('items in the list:', 'লিস্টে আইটেম:') + ' <b data-v></b><input type="range" min="10" max="10000" step="10" value="500" data-r></label><div class="bars"><div class="vbar"><span><code>' + eager + '</code></span><span class="tr"><i data-a style="background:var(--bad)"></i></span><span data-av></span></div><div class="vbar"><span><code>' + lazy + '</code></span><span class="tr"><i data-b style="background:var(--ok)"></i></span><span data-bv></span></div></div><p class="cap" data-c></p>'),
      init: function (el) {
        function paint() {
          var n = Number(el.querySelector('[data-r]').value), vis = Math.min(n, 14);
          el.querySelector('[data-v]').textContent = n.toLocaleString('en');
          el.querySelector('[data-a]').style.width = '100%'; el.querySelector('[data-av]').textContent = n.toLocaleString('en');
          el.querySelector('[data-b]').style.width = Math.max(1, vis / n * 100) + '%'; el.querySelector('[data-bv]').textContent = vis;
          var mb = (n * 0.004).toFixed(1);
          el.querySelector('[data-c]').innerHTML = L('The eager list builds all ' + n.toLocaleString('en') + ' rows up front (roughly ' + mb + ' MB of widgets). The lazy one builds only the ~' + vis + ' on screen, and builds more as you scroll.', 'Eager লিস্ট শুরুতেই ' + bd(n.toLocaleString('en')) + 'টা row এর সবগুলো বানিয়ে ফেলে (মোটামুটি ' + bd(mb) + ' MB এর widget)। Lazy লিস্ট শুধু স্ক্রিনে দেখা যাওয়া ~' + bd(vis) + 'টা বানায়, আর স্ক্রল করলে বাকিগুলো বানায়।');
        }
        el.addEventListener('input', paint); paint();
      }
    };
  }
  function drillTimer(qs) {
    return {
      html: box(L('practise: answer out loud in 2 minutes', 'প্র্যাকটিস: ২ মিনিটে জোরে জোরে উত্তর দিন'), '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50" data-fg stroke-dasharray="314.16" stroke-dashoffset="0"/><text x="60" y="68" text-anchor="middle" data-tt>2:00</text></svg><div style="flex:1;min-width:220px"><p data-q style="font-size:17px;font-weight:600">' + L('Press "New question" to start.', 'শুরু করতে "নতুন প্রশ্ন" চাপুন।') + '</p><p class="vhint">' + L('Definition → small example → trade-off. Stop when the ring runs out.', 'সংজ্ঞা → ছোট উদাহরণ → trade-off। রিং শেষ হলে থামুন।') + '</p></div></div><div class="row"><button class="vb pri" type="button" data-d="new">' + L('🎲 New question', '🎲 নতুন প্রশ্ন') + '</button><button class="vb" type="button" data-d="stop">' + L('Stop', 'থামুন') + '</button></div>'),
      init: function (el) {
        var t = null, left = 120, last = -1;
        function draw() {
          el.querySelector('[data-tt]').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
          el.querySelector('[data-fg]').setAttribute('stroke-dashoffset', String(314.16 * (1 - left / 120)));
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-d]'); if (!b) return;
          if (t) { clearInterval(t); t = null; }
          if (b.getAttribute('data-d') === 'new') {
            var k; do { k = Math.floor(Math.random() * qs.length); } while (k === last && qs.length > 1); last = k;
            el.querySelector('[data-q]').innerHTML = qs[k]; left = 120; draw();
            t = setInterval(function () { left--; draw(); if (left <= 0) { clearInterval(t); t = null; el.querySelector('[data-tt]').textContent = '✓'; } }, 1000);
          }
        });
        draw();
      }
    };
  }

  // ---------- Flutter ----------
  var F = {
    start: rounds(['Dart and Flutter', 'Dart আর Flutter']),
    'dart-basics': sorter(L('does this compile? (null safety)', 'এটা কি compile হবে? (null safety)'), [L('✅ Compiles', '✅ Compile হবে'), L('❌ Error', '❌ Error')], [
      ['1', '<code>String name = null;</code>', L('Error. A plain <code>String</code> can never be null. That’s the whole point of null safety.', 'Error। সাধারণ <code>String</code> কখনো null হতে পারে না। null safety এর পুরো মানেটাই এটা।')],
      ['0', '<code>String? name = null;</code>', L('Compiles. The <code>?</code> says "this may be empty".', 'Compile হবে। <code>?</code> চিহ্নটা বলে দেয় "এটা খালি থাকতে পারে"।')],
      ['1', '<code>String? name; print(name.length);</code>', L('Error. Dart makes you handle the empty case first: <code>name?.length</code> or a null check.', 'Error। Dart আগে খালি থাকার কেসটা সামলাতে বাধ্য করে: <code>name?.length</code> লিখুন, অথবা একটা null check দিন।')],
      ['0', '<code>final count = 3; // type is int</code>', L('Compiles. Dart works out the type for you, and <code>final</code> means it’s set once.', 'Compile হবে। Type টা Dart নিজেই বুঝে নেয়, আর <code>final</code> মানে মান একবারই সেট হবে।')],
      ['1', '<code>const now = DateTime.now();</code>', L('Error. <code>const</code> must be known when compiling, and the time is only known when the app runs. Use <code>final</code>.', 'Error। <code>const</code> এর মান compile এর সময়েই জানা থাকতে হয়, কিন্তু সময়টা জানা যায় কেবল অ্যাপ চলার সময়। এখানে <code>final</code> ব্যবহার করুন।')]
    ]),
    'dart-functions': stepper(L('a collection pipeline, one step at a time', 'collection pipeline, এক ধাপ করে'), [
      [L('Start with a list', 'শুরুতে একটা লিস্ট'), '<pre class="mini">final prices = [120, 45, 300, 80, 999, 15];</pre>' + chips(['120', '45', '300', '80', '999', '15'])],
      ['.where((p) => p >= 80)', '<p>' + L('Keep only what passes the test.', 'যেগুলো টেস্টে পাস করে, শুধু সেগুলো রাখুন।') + '</p>' + chips(['120', '45', '300', '80', '999', '15'], ['on', 'off', 'on', 'on', 'on', 'off'])],
      ['.map((p) => p * 2)', '<p>' + L('Change every item that survived.', 'যেগুলো টিকে গেল, তাদের প্রত্যেকটাকে বদলে দিন।') + '</p>' + chips(['240', '600', '160', '1998'], ['on', 'on', 'on', 'on'])],
      ['.take(3).toList()', '<p>' + L('Iterables are lazy: nothing really runs until you ask for a result like <code>toList()</code>.', 'Iterable অলস: <code>toList()</code> এর মতো করে ফলাফল না চাওয়া পর্যন্ত আসলে কিছুই চলে না।') + '</p>' + chips(['240', '600', '160'], ['ok', 'ok', 'ok'])]
    ]),
    'dart-oop': flips(L('class tools: tap to see when to use each', 'class এর হাতিয়ার: কোনটা কখন লাগে, ট্যাপ করে দেখুন'), [
      ['🏛️', 'abstract class', L('A shared base with some code filled in. Use it when subclasses share behaviour.', 'একটা কমন ভিত্তি, যেখানে কিছু কোড আগেই লেখা থাকে। Subclass গুলো একই আচরণ শেয়ার করলে এটা ব্যবহার করুন।')],
      ['📜', 'interface (implements)', L('A promise of what methods exist, no code shared. Great for swapping a real API with a fake in tests.', 'কোন কোন method থাকবে তার একটা কথা দেওয়া, কোনো কোড শেয়ার হয় না। টেস্টে আসল API এর জায়গায় fake বসাতে দারুণ কাজে দেয়।')],
      ['🧩', 'mixin (with)', L('A bag of behaviour you can add to many unrelated classes, like <code>TickerProviderStateMixin</code>.', 'আচরণের একটা থলে, যেটা একে অপরের সাথে সম্পর্কহীন অনেক class এ জুড়ে দেওয়া যায়, যেমন <code>TickerProviderStateMixin</code>।')],
      ['➕', 'extension', L('Adds methods to a type you don’t own, like <code>"hi".capitalize()</code>.', 'যে type আপনার নিজের না, তাতেও নতুন method জুড়ে দেয়, যেমন <code>"hi".capitalize()</code>।')],
      ['🏭', 'factory constructor', L('A constructor that can return a cached object or a subclass, like <code>fromJson</code>.', 'এমন constructor যেটা cache করা object বা কোনো subclass ফেরত দিতে পারে, যেমন <code>fromJson</code>।')],
      ['🧊', 'const constructor', L('Creates one shared, frozen object. <code>const Text("Hi")</code> is reused instead of rebuilt.', 'একটাই শেয়ার করা, জমাট object তৈরি করে। <code>const Text("Hi")</code> বারবার নতুন করে বানানো হয় না, আগেরটাই আবার ব্যবহার হয়।')]
    ]),
    dart3: stepper(L('sealed classes: the compiler has your back', 'sealed class: compiler আপনাকে পাহারা দেয়'), [
      [L('You define the only possible states', 'কোন কোন state সম্ভব, তা আপনিই ঠিক করে দেন'), '<pre class="mini">sealed class Payment {}\nclass Paid extends Payment {}\nclass Failed extends Payment { final String why; ... }</pre>'],
      [L('A switch handles every case', 'একটা switch সব কেস সামলায়'), '<pre class="mini">final text = switch (p) {\n  Paid() =&gt; "Thank you!",\n  Failed(:final why) =&gt; "Failed: $why",\n};  // ✅ compiles</pre>' + chips(['Paid ✓', 'Failed ✓'], ['ok', 'ok'])],
      [L('Someone adds a new state…', 'কেউ একটা নতুন state যোগ করলেন…'), '<pre class="mini">class Refunded extends Payment {}</pre>' + chips(['Paid ✓', 'Failed ✓', 'Refunded ?'], ['ok', 'ok', 'bad'])],
      [L('…and the build fails until it’s handled 🎉', '…আর সেটা না সামলানো পর্যন্ত build ফেল করে 🎉'), '<p>' + L('Every switch that forgot <code>Refunded</code> becomes a compile error, not a bug a customer finds. That’s why sealed classes are perfect for UI states.', 'যে switch গুলো <code>Refunded</code> এর কথা ভুলে গেছে, সবগুলোই compile error হয়ে যায়। কাস্টমারের হাতে bug হয়ে ধরা পড়ে না। এজন্যই UI state এর জন্য sealed class একদম মানানসই।') + '</p>' + chips(['Paid ✓', 'Failed ✓', 'Refunded ✓'], ['ok', 'ok', 'ok'])]
    ]),
    async: (function () {
      var code = '<pre class="mini">print("A");\nFuture(() =&gt; print("B"));\nscheduleMicrotask(() =&gt; print("C"));\nprint("D");</pre>';
      function q(stack, micro, ev, out, h) { return [h[0], code + '<p>' + h[1] + '</p>' + cols([[L('running now', 'এখন চলছে'), stack, !!stack], ['microtask queue', micro, !!micro], ['event queue', ev, !!ev], [L('printed', 'প্রিন্ট হয়েছে'), '<b style="font-size:18px">' + out + '</b>', false]])]; }
      return stepper(L('predict the print order: the event loop', 'কোনটা আগে প্রিন্ট হবে, আন্দাজ করুন: event loop'), [
        q('<span class="chip on">print A</span>', '', '', 'A', [L('Line 1 runs right away', '১ নম্বর লাইন সাথে সাথে চলে'), L('Normal code runs straight through first.', 'সাধারণ কোড আগে একটানা শেষ পর্যন্ত চলে।')]),
        q('', '', '<span class="chip">B</span>', 'A', [L('Future goes to the back of the line', 'Future গিয়ে লাইনের একদম পেছনে দাঁড়ায়'), L('A <code>Future(...)</code> joins the event queue. It must wait.', '<code>Future(...)</code> গিয়ে event queue তে ঢোকে। তাকে অপেক্ষা করতেই হবে।')]),
        q('', '<span class="chip">C</span>', '<span class="chip">B</span>', 'A', [L('Microtask gets a fast lane', 'Microtask পায় আলাদা দ্রুত লেন'), L('<code>scheduleMicrotask</code> joins the microtask queue, which always goes first.', '<code>scheduleMicrotask</code> গিয়ে microtask queue তে ঢোকে, আর এই queue সবসময় আগে সুযোগ পায়।')]),
        q('<span class="chip on">print D</span>', '<span class="chip">C</span>', '<span class="chip">B</span>', 'A D', [L('The last normal line runs', 'শেষ সাধারণ লাইনটা চলে'), L('Only now is the current code finished.', 'এতক্ষণে চলতি কোডটা শেষ হলো।')]),
        q('<span class="chip on">C</span>', '', '<span class="chip">B</span>', 'A D C', [L('Empty the microtasks first', 'আগে সব microtask খালি হয়'), L('Before any event, every microtask runs.', 'কোনো event চলার আগে প্রতিটা microtask চলে যায়।')]),
        q('<span class="chip on">B</span>', '', '', 'A D C B', [L('Finally the event queue', 'সবশেষে event queue'), L('Answer: A, D, C, B. Interviewers love this one.', 'উত্তর: A, D, C, B। ইন্টারভিউয়াররা এই প্রশ্নটা খুব পছন্দ করেন।')])
      ]);
    })(),
    'streams-isolates': {
      html: box(L('why heavy work belongs on another isolate', 'ভারী কাজ কেন আলাদা isolate এ পাঠাবেন'), '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div class="spin" data-sp></div><div style="flex:1;min-width:220px"><p class="cap" style="text-align:left" data-c>' + L('This spinner is your UI. Keep it moving!', 'এই spinner টাই আপনার UI। এটাকে ঘুরতে দিন!') + '</p></div></div><div class="row"><button class="vb" type="button" data-w="main">' + L('Parse 20 MB JSON on the main isolate', '২০ MB JSON main isolate এ parse করুন') + '</button><button class="vb pri" type="button" data-w="iso">' + L('Parse it with Isolate.run', 'Isolate.run দিয়ে parse করুন') + '</button></div>'),
      init: function (el) {
        var sp = el.querySelector('[data-sp]'), c = el.querySelector('[data-c]'), busy = false;
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-w]'); if (!b || busy) return; busy = true;
          if (b.getAttribute('data-w') === 'main') { sp.classList.add('frozen'); c.innerHTML = L('🥶 Frozen! The main isolate is busy parsing, so it can’t draw frames. Users see a stuck screen.', '🥶 জমে গেছে! Main isolate parse করতে ব্যস্ত, তাই frame আঁকতে পারছে না। ইউজার দেখেন আটকে থাকা একটা স্ক্রিন।'); setTimeout(function () { sp.classList.remove('frozen'); c.innerHTML = L('Done, after a long freeze. That’s jank.', 'শেষ হলো, কিন্তু অনেকক্ষণ জমে থাকার পরে। এটাকেই বলে jank।'); busy = false; }, 2200); }
          else { c.innerHTML = L('😌 Still smooth. Another isolate does the parsing with its own memory, and sends back the result.', '😌 এখনো একদম মসৃণ। আরেকটা isolate নিজের মেমোরি নিয়ে parse করছে, কাজ শেষে ফলাফল ফেরত পাঠাবে।'); setTimeout(function () { c.innerHTML = L('✓ Parsed, and the UI never stopped. Use Isolate.run (or compute) for big JSON, images and crypto.', '✓ Parse হয়ে গেল, আর UI একবারও থামেনি। বড় JSON, ছবি বা crypto এর কাজে Isolate.run (অথবা compute) ব্যবহার করুন।'); busy = false; }, 2200); }
        });
      }
    },
    'widgets-trees': stepper(L('three trees: blueprint, manager, painter', 'তিনটা tree: নকশা, ম্যানেজার, রংমিস্ত্রি'), [
      [L('Widget: the blueprint', 'Widget: নকশা'), '<p>' + L('Cheap, short-lived descriptions. You make new ones on every build. Think of a recipe card.', 'সস্তা, অল্পদিনের বর্ণনা। প্রতিটা build এ নতুন করে বানানো হয়। রান্নার রেসিপি কার্ডের মতো ভাবুন।') + '</p>' + cols([['widget', '<span class="chip on">Text("3")</span>', true], ['element', '<span class="chip">TextElement</span>'], ['render object', '<span class="chip">RenderParagraph</span>']])],
      [L('Element: the manager', 'Element: ম্যানেজার'), '<p>' + L('Long-lived. It holds state and remembers where each widget sits in the tree.', 'অনেকদিন বাঁচে। State ধরে রাখে, আর মনে রাখে কোন widget tree এর কোথায় বসে আছে।') + '</p>' + cols([['widget', '<span class="chip">Text("3")</span>'], ['element', '<span class="chip on">TextElement</span>', true], ['render object', '<span class="chip">RenderParagraph</span>']])],
      [L('RenderObject: the painter', 'RenderObject: রংমিস্ত্রি'), '<p>' + L('Expensive. Does layout and painting. Flutter tries hard to reuse it.', 'দামি। Layout আর painting এর কাজ এটাই করে। Flutter যতটা পারে এটাকে আবার ব্যবহার করতে চায়।') + '</p>' + cols([['widget', '<span class="chip">Text("3")</span>'], ['element', '<span class="chip">TextElement</span>'], ['render object', '<span class="chip on">RenderParagraph</span>', true]])],
      [L('setState → new widget, same element', 'setState → নতুন widget, একই element'), '<p>' + L('The new blueprint <code>Text("4")</code> has the same type and key, so the element stays and just updates the painter. Nothing is rebuilt from scratch.', 'নতুন নকশা <code>Text("4")</code> এর type আর key আগেরটার মতোই, তাই element থেকে যায়, শুধু রংমিস্ত্রিকে আপডেট করে দেয়। কিছুই একদম গোড়া থেকে নতুন করে বানাতে হয় না।') + '</p>' + cols([['widget', '<span class="chip on">' + L('Text("4") new', 'Text("4") নতুন') + '</span>', true], ['element', '<span class="chip ok">' + L('kept ✓', 'রয়ে গেল ✓') + '</span>'], ['render object', '<span class="chip ok">' + L('updated ✓', 'আপডেট হলো ✓') + '</span>']])]
    ]),
    'lifecycle-keys': (function () {
      var S = ['createState', 'initState', 'didChangeDependencies', 'build', 'setState → build', 'didUpdateWidget', 'deactivate', 'dispose'];
      var N = [
        L('Flutter creates the State object once.', 'Flutter State object টা একবারই তৈরি করে।'),
        L('Runs once. Start controllers and subscriptions here.', 'একবারই চলে। Controller আর subscription এখানেই চালু করুন।'),
        L('Runs after initState, and when an InheritedWidget (like Theme) changes.', 'initState এর পরে চলে, আর যখন কোনো InheritedWidget (যেমন Theme) বদলায় তখনও।'),
        L('Runs many times. Keep it fast and side-effect free.', 'বারবার চলে। তাই এটাকে দ্রুত রাখুন, আর এখানে কোনো side effect রাখবেন না।'),
        L('You changed something. build runs again.', 'আপনি কিছু একটা বদলালেন। build আবার চলে।'),
        L('The parent rebuilt with new settings for this widget. Compare old and new.', 'Parent এই widget এর জন্য নতুন সেটিং নিয়ে rebuild হলো। পুরনো আর নতুনটা মিলিয়ে দেখুন।'),
        L('Removed from the tree, maybe moved somewhere else (with a GlobalKey).', 'Tree থেকে সরানো হলো, হয়তো অন্য কোথাও নিয়ে যাওয়া হচ্ছে (GlobalKey দিয়ে)।'),
        L('Gone for good. Cancel and dispose everything you started.', 'চিরতরে বিদায়। যা যা চালু করেছিলেন, সব cancel আর dispose করে দিন।')
      ];
      return stepper(L('the StatefulWidget lifecycle', 'StatefulWidget এর lifecycle'), S.map(function (n, k) { return [n + '()', pills(S, k) + '<p>' + N[k] + '</p>']; }));
    })(),
    layout: {
      html: box(L('constraints go down, sizes go up', 'constraint নামে নিচে, size ওঠে উপরে'), '<label class="f">' + L('parent width:', 'parent এর width:') + ' <b data-pv></b><input type="range" min="120" max="420" value="360" data-pw></label><div class="row"><button class="vb" type="button" data-m="loose" aria-pressed="true">' + L('Inside a Center (loose)', 'Center এর ভেতরে (loose)') + '</button><button class="vb" type="button" data-m="tight" aria-pressed="false">' + L('Directly in the parent (tight)', 'সরাসরি parent এর ভেতরে (tight)') + '</button></div><div class="lay-parent" data-p><div class="lay-child" data-ch>child</div></div><pre class="mini" data-code></pre><p class="cap" data-c></p>'),
      init: function (el) {
        var mode = 'loose';
        function paint() {
          var pw = Number(el.querySelector('[data-pw]').value), want = 300, got = mode === 'tight' ? pw : Math.min(want, pw);
          el.querySelector('[data-pv]').textContent = pw + ' px';
          var p = el.querySelector('[data-p]'); p.style.width = pw + 'px'; p.classList.toggle('tight', mode === 'tight');
          var ch = el.querySelector('[data-ch]'); ch.style.width = (mode === 'tight' ? pw - 4 : got) + 'px'; ch.innerHTML = L('wants 300 · got ' + got, '৩০০ চায় · পেল ' + bd(got));
          el.querySelector('[data-code]').textContent = mode === 'tight' ? 'SizedBox(width: ' + pw + ', height: 120,\n  child: Container(width: 300))' : 'SizedBox(width: ' + pw + ', height: 120,\n  child: Center(child: Container(width: 300)))';
          el.querySelector('[data-c]').innerHTML = mode === 'tight' ? L('Tight: the parent says "be exactly ' + pw + ' px". The child’s width: 300 is ignored. This surprises everyone once.', 'Tight: parent বলে "ঠিক ' + bd(pw) + ' px হও"। Child এর width: 300 পাত্তাই পায় না। জীবনে একবার হলেও এটা সবাইকে অবাক করে।') : (pw < want ? L('Loose, but the parent is narrower than 300, so the child is squeezed to ' + pw + ' px. A parent always wins.', 'Loose, কিন্তু parent ৩০০ এর চেয়ে সরু, তাই child চেপে ' + bd(pw) + ' px হয়ে যায়। শেষ কথা সবসময় parent এর।') : L('Loose: Center says "up to ' + pw + ' px". The child picks 300 and Center places it.', 'Loose: Center বলে "' + bd(pw) + ' px পর্যন্ত হতে পারো"। Child বেছে নেয় ৩০০, আর Center তাকে জায়গামতো বসিয়ে দেয়।'));
          el.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === mode ? 'true' : 'false'); });
        }
        el.addEventListener('input', paint);
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) { mode = b.getAttribute('data-m'); paint(); } });
        paint();
      }
    },
    navigation: backstack([L('🏠 Home', '🏠 হোম'), L('🛍️ Product list', '🛍️ পণ্যের লিস্ট'), L('📦 Product details', '📦 পণ্যের বিস্তারিত'), L('🛒 Cart', '🛒 কার্ট'), L('💳 Checkout', '💳 চেকআউট')]),
    state: sorter(L('which tool fits this state?', 'এই state এর জন্য কোন টুল মানানসই?'), ['setState', 'Riverpod / Provider', 'Bloc'], [
      ['0', L('A checkbox that only this one widget cares about', 'এমন একটা checkbox, যেটা নিয়ে শুধু এই একটা widget এরই মাথাব্যথা'), L('setState. Local, simple state needs nothing fancier.', 'setState। লোকাল, সহজ state এর জন্য এর চেয়ে জমকালো কিছু লাগে না।')],
      ['1', L('The cart total, shown on three different screens', 'কার্টের মোট দাম, যেটা তিনটা আলাদা স্ক্রিনে দেখায়'), L('Riverpod or Provider. Shared state that several screens read and rebuild from.', 'Riverpod বা Provider। শেয়ার করা state, যেটা কয়েকটা স্ক্রিন পড়ে আর সেই অনুযায়ী rebuild হয়।')],
      ['2', L('A payment flow with many events, strict states and an audit log of every step', 'একটা payment flow, যেখানে অনেক event, কড়া নিয়মের state, আর প্রতিটা ধাপের audit log লাগে'), L('Bloc fits well: events in, states out, easy to log and test every transition. Riverpod can do it too; say why you chose.', 'এখানে Bloc ভালো মানায়: event ঢোকে, state বের হয়, প্রতিটা পরিবর্তন log আর টেস্ট করা সহজ। Riverpod দিয়েও করা যায়, তবে কেন বেছে নিলেন সেটা বলুন।')],
      ['0', L('Whether a password field shows or hides its text', 'Password field লেখা দেখাবে নাকি লুকাবে'), L('setState. It lives and dies with that one field.', 'setState। এই state ওই একটা field এর সাথেই জন্মায়, ওটার সাথেই শেষ হয়।')],
      ['1', L('The logged-in user, needed across the whole app', 'লগইন করা ইউজার, যাকে পুরো অ্যাপ জুড়ে লাগে'), L('Riverpod or Provider. App-wide state with easy dependency injection.', 'Riverpod বা Provider। পুরো অ্যাপের state, সাথে সহজ dependency injection।')]
    ]),
    architecture: layers([['UI', 'widgets'], ['ViewModel', L('state + logic', 'state + logic')], ['Repository', L('one source of truth', 'সত্যের একমাত্র উৎস')], ['Local DB', 'Drift / sqflite'], ['API', 'http / dio']]),
    data: sorter(L('where should this data live?', 'এই ডেটা কোথায় রাখবেন?'), ['SharedPreferences', L('Secure storage', 'Secure storage'), 'SQLite (Drift)', L('A file', 'একটা ফাইল')], [
      ['0', L('Dark mode on or off', 'Dark mode চালু নাকি বন্ধ'), L('SharedPreferences. A small, non-secret setting.', 'SharedPreferences। ছোট্ট একটা সেটিং, গোপন কিছু না।')],
      ['1', L('The login token', 'লগইন token'), L('Secure storage (Keychain / Keystore). Never plain preferences.', 'Secure storage (Keychain / Keystore)। কখনোই সাধারণ preferences এ না।')],
      ['2', L('20,000 orders you search and filter', '২০,০০০ অর্ডার, যেগুলো সার্চ আর ফিল্টার করতে হয়'), L('SQLite with Drift or sqflite. Queries, indexes, transactions.', 'Drift বা sqflite দিয়ে SQLite। Query, index, transaction সব পাবেন।')],
      ['3', L('A 4 MB receipt PDF you downloaded', 'ডাউনলোড করা ৪ MB এর একটা রিসিট PDF'), L('A file in the app’s documents folder, with its path saved in the database.', 'অ্যাপের documents ফোল্ডারে একটা ফাইল হিসেবে রাখুন, আর তার path টা database এ সেভ করুন।')]
    ]),
    performance: lazyList('ListView(children: …)', 'ListView.builder'),
    platform: stepper(L('a platform channel call, step by step', 'platform channel কল, ধাপে ধাপে'), [
      [L('1. Dart asks', '১. Dart জিজ্ঞেস করে'), '<pre class="mini">final level = await channel.invokeMethod&lt;int&gt;("battery");</pre>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'r', t: '"battery"', lg: 1 })],
      [L('2. The message is encoded', '২. মেসেজটা encode হয়'), '<p>' + L('The standard codec turns the method name and arguments into bytes. Only simple types cross: numbers, strings, lists, maps.', 'Standard codec method এর নাম আর argument গুলোকে byte এ বদলে ফেলে। ওপারে যেতে পারে শুধু সহজ type: number, string, list, map।') + '</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'r', t: '0x0A 0x62…' })],
      [L('3. Native code does the work', '৩. Native কোড কাজটা করে'), '<p>' + L('On the platform’s main thread, so slow work should move to a background thread there.', 'কাজটা হয় platform এর main thread এ, তাই ধীর কাজ থাকলে সেটা ওখানেই একটা background thread এ সরিয়ে দিন।') + '</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { rg: 1 })],
      [L('4. The reply comes back', '৪. উত্তর ফিরে আসে'), '<p>' + L('Dart gets <code>87</code>, or a <code>PlatformException</code> if something failed. Always handle that case.', 'Dart পায় <code>87</code>, আর কিছু গড়বড় হলে পায় <code>PlatformException</code>। এই কেসটা সবসময় সামলাবেন।') + '</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'l', t: '87', lg: 1 })]
    ]),
    animations: {
      html: box(L('feel the curves', 'curve গুলো নিজে অনুভব করুন'), '<div class="row"><button class="vb" type="button" data-cv="linear" aria-pressed="false">Curves.linear</button><button class="vb" type="button" data-cv="cubic-bezier(.42,0,1,1)" aria-pressed="false">easeIn</button><button class="vb" type="button" data-cv="cubic-bezier(0,0,.58,1)" aria-pressed="true">easeOut</button><button class="vb" type="button" data-cv="cubic-bezier(.4,0,.2,1)" aria-pressed="false">fastOutSlowIn</button><button class="vb" type="button" data-cv="cubic-bezier(.34,1.56,.64,1)" aria-pressed="false">easeOutBack</button></div><label class="f">' + L('duration:', 'duration:') + ' <b data-dv></b><input type="range" min="150" max="1500" step="50" value="450" data-du></label><div class="track"><div class="ball" data-ball></div></div><div class="row"><button class="vb pri" type="button" data-go>' + L('▶ Animate', '▶ চালিয়ে দেখুন') + '</button></div><pre class="mini" data-code></pre><p class="cap" data-c></p>'),
      init: function (el) {
        var curve = 'cubic-bezier(0,0,.58,1)', name = 'easeOut', at = false;
        function code() {
          var d = el.querySelector('[data-du]').value; el.querySelector('[data-dv]').textContent = d + ' ms';
          el.querySelector('[data-code]').textContent = 'AnimatedAlign(\n  duration: const Duration(milliseconds: ' + d + '),\n  curve: Curves.' + name + ',\n  alignment: moved ? Alignment.centerRight : Alignment.centerLeft,\n  child: const Ball(),\n)';
          el.querySelector('[data-c]').innerHTML = Number(d) < 200 ? L('Too fast to notice.', 'এত দ্রুত যে চোখেই পড়ে না।') : Number(d) > 900 ? L('Feels slow. Most UI motion lives between 200 and 500 ms.', 'ধীর লাগছে। বেশিরভাগ UI animation ২০০ থেকে ৫০০ ms এর মধ্যে থাকে।') : L('A comfortable speed for most UI motion.', 'বেশিরভাগ UI animation এর জন্য আরামদায়ক গতি।');
        }
        el.addEventListener('input', code);
        el.addEventListener('click', function (e) {
          var c = e.target.closest('[data-cv]');
          if (c) { curve = c.getAttribute('data-cv'); name = c.textContent.replace('Curves.', ''); el.querySelectorAll('[data-cv]').forEach(function (b) { b.setAttribute('aria-pressed', b === c ? 'true' : 'false'); }); code(); }
          if (e.target.closest('[data-go]') || c) {
            var ball = el.querySelector('[data-ball]'), d = el.querySelector('[data-du]').value;
            ball.style.transition = 'left ' + d + 'ms ' + curve; at = !at; ball.classList.toggle('go', at);
          }
        });
        code();
      }
    },
    testing: sorter(L('which kind of test catches this?', 'কোন ধরনের টেস্ট এটা ধরবে?'), ['Unit', 'Widget', 'Integration'], [
      ['0', L('The tax on 3 lattes is calculated correctly', '৩টা latte এর ট্যাক্স ঠিকঠাক হিসাব হচ্ছে'), L('Unit test. Pure logic, runs in milliseconds.', 'Unit test। শুধুই logic, চলে কয়েক millisecond এ।')],
      ['1', L('Tapping "Add" shows the item in the cart list', '"Add" এ ট্যাপ করলে আইটেমটা কার্টের লিস্টে দেখা যায়'), L('Widget test. One screen, fake data, no real device needed.', 'Widget test। একটা স্ক্রিন, fake ডেটা, আসল ডিভাইস লাগে না।')],
      ['2', L('Log in, buy something, and see the receipt on a real phone', 'আসল ফোনে লগইন করে কিছু কিনে রিসিট দেখা'), L('Integration test. The whole app, end to end. Slow, so keep only a few.', 'Integration test। পুরো অ্যাপ, শুরু থেকে শেষ পর্যন্ত। ধীর চলে, তাই অল্প কয়েকটাই রাখুন।')],
      ['1', L('The error message appears when the API fails', 'API ফেল করলে error মেসেজ দেখা যায়'), L('Widget test with a fake repository that throws.', 'Widget test, সাথে এমন একটা fake repository যেটা ইচ্ছা করে error throw করে।')],
      ['0', L('An order sent twice with the same key is only saved once', 'একই key দিয়ে দুবার পাঠানো অর্ডার একবারই সেভ হয়'), L('Unit test on the repository with an in-memory database.', 'Repository এর ওপর unit test, সাথে in-memory database।')]
    ]),
    drills: drillTimer([
      L('What happens when you call setState?', 'setState কল করলে আসলে কী হয়?'),
      L('Explain the difference between StatelessWidget and StatefulWidget.', 'StatelessWidget আর StatefulWidget এর পার্থক্য বুঝিয়ে বলুন।'),
      L('How does the event loop decide what runs next?', 'Event loop কীভাবে ঠিক করে এর পরে কোনটা চলবে?'),
      L('When would you use a GlobalKey?', 'কখন GlobalKey ব্যবহার করবেন?'),
      L('How would you make a list of 10,000 items smooth?', '১০,০০০ আইটেমের একটা লিস্ট কীভাবে মসৃণ রাখবেন?'),
      L('Riverpod or Bloc for a POS app? Defend your choice.', 'POS অ্যাপের জন্য Riverpod নাকি Bloc? নিজের পছন্দের পক্ষে যুক্তি দিন।'),
      L('How do you keep an app working offline?', 'ইন্টারনেট ছাড়াও একটা অ্যাপ কীভাবে চালু রাখবেন?'),
      L('Walk me through how you would debug jank.', 'Jank হলে কীভাবে debug করবেন, ধাপে ধাপে বলুন।'),
      L('What is a BuildContext, really?', 'BuildContext আসলে জিনিসটা কী?'),
      L('Design an image-heavy feed for cheap phones.', 'সস্তা ফোনের জন্য ছবিতে ভরা একটা feed ডিজাইন করুন।')
    ])
  };

  // ---------- Android / Kotlin ----------
  var K = {
    start: rounds(['Kotlin and Android', 'Kotlin আর Android']),
    'kotlin-basics': sorter(L('null safety: what happens?', 'null safety: কী হবে?'), [L('✅ Compiles, safe', '✅ Compile হয়, নিরাপদ'), L('⚠️ Compiles, may crash', '⚠️ Compile হয়, crash করতে পারে'), L('❌ Won’t compile', '❌ Compile হবে না')], [
      ['2', '<code>val name: String = null</code>', L('Won’t compile. A plain <code>String</code> can’t hold null.', 'Compile হবে না। সাধারণ <code>String</code> এ null রাখা যায় না।')],
      ['0', '<code>val len = name?.length ?: 0</code>', L('Safe. <code>?.</code> skips when null, <code>?:</code> gives a default.', 'নিরাপদ। null হলে <code>?.</code> কাজটা বাদ দেয়, আর <code>?:</code> একটা default মান দেয়।')],
      ['1', '<code>val len = name!!.length</code>', L('Compiles, but crashes with NullPointerException if name is null. Avoid <code>!!</code> in real code.', 'Compile হয়, কিন্তু name null হলে NullPointerException দিয়ে crash করে। আসল কোডে <code>!!</code> এড়িয়ে চলুন।')],
      ['2', '<code>val count = 3; count = 4</code>', L('Won’t compile. <code>val</code> can’t be reassigned. Use <code>var</code> if it must change.', 'Compile হবে না। <code>val</code> এ নতুন মান বসানো যায় না। মান বদলাতেই হলে <code>var</code> ব্যবহার করুন।')],
      ['0', '<code>if (name != null) println(name.length)</code>', L('Safe. Smart cast: inside the if, Kotlin knows it isn’t null.', 'নিরাপদ। এটাকে বলে smart cast: if এর ভেতরে Kotlin জানে যে এটা null না।')]
    ]),
    functions: flips(L('scope functions: tap to see when to use each', 'scope function: কোনটা কখন লাগে, ট্যাপ করে দেখুন'), [
      ['🔎', 'let', L('Run code only if something isn’t null: <code>user?.let { show(it) }</code>. Returns the lambda result.', 'কোনো কিছু null না হলে তবেই কোড চালান: <code>user?.let { show(it) }</code>। ফেরত দেয় lambda এর রেজাল্ট।')],
      ['🛠️', 'apply', L('Configure an object and get the object back: <code>Paint().apply { color = RED }</code>.', 'একটা object সেটআপ করুন, আর ফেরত পান সেই object টাই: <code>Paint().apply { color = RED }</code>।')],
      ['👀', 'also', L('Do something extra (like logging) and pass the same object on.', 'বাড়তি কোনো কাজ করুন (যেমন logging), আর একই object টা সামনে পাঠিয়ে দিন।')],
      ['🏃', 'run', L('Compute a value using an object’s members, returns the result.', 'একটা object এর member দিয়ে কোনো মান হিসাব করুন, ফেরত দেয় সেই রেজাল্ট।')],
      ['🤝', 'with', L('Like run, but the object goes in as an argument: <code>with(binding) { title.text = "Hi" }</code>.', 'run এর মতোই, তবে object টা যায় argument হিসেবে: <code>with(binding) { title.text = "Hi" }</code>।')]
    ]),
    oop: flips(L('Kotlin’s special classes', 'Kotlin এর বিশেষ class গুলো'), [
      ['📦', 'data class', L('Holds data. You get equals, hashCode, toString and copy for free.', 'ডেটা ধরে রাখে। equals, hashCode, toString আর copy পেয়ে যান ফ্রিতে।')],
      ['🔒', 'sealed class / interface', L('A closed set of types. <code>when</code> must handle all of them, perfect for UI states.', 'নির্দিষ্ট কয়েকটা type এর একটা বন্ধ সেট। <code>when</code> কে সবগুলোই সামলাতে হয়, তাই UI state এর জন্য একদম পারফেক্ট।')],
      ['1️⃣', 'object', L('A single instance, created lazily. Good for stateless helpers.', 'মাত্র একটা instance, দরকার পড়লে তবেই তৈরি হয়। state ছাড়া helper এর জন্য ভালো।')],
      ['🔢', 'enum class', L('A fixed list of constants, each the same shape.', 'নির্দিষ্ট কিছু constant এর লিস্ট, সবগুলোর গঠন একই রকম।')],
      ['📜', 'interface', L('A contract, can have default methods. Swap real and fake in tests.', 'একটা চুক্তি, এতে default method ও থাকতে পারে। টেস্টে আসলটার জায়গায় fake বসিয়ে দিতে পারেন।')],
      ['🎁', 'value class', L('Wraps one value with no runtime cost, like <code>OrderId(String)</code>, so you can’t mix up ids.', 'runtime এ কোনো খরচ ছাড়াই একটা মানকে মুড়ে রাখে, যেমন <code>OrderId(String)</code>, যাতে এক id এর জায়গায় ভুল করে আরেকটা বসে না যায়।')]
    ]),
    collections: stepper(L('List vs Sequence: eager vs lazy', 'List বনাম Sequence: eager বনাম lazy'), [
      [L('The pipeline', 'pipeline টা'), '<pre class="mini">listOf(1, 2, 3, 4, 5, 6)\n  .filter { it % 2 == 0 }\n  .map { it * 10 }\n  .first()</pre>'],
      [L('List: filter runs on everything first', 'List: আগে সবার উপর filter চলে'), '<p>' + L('A list finishes each step for all items, making a new list each time.', 'List প্রতিটা ধাপ সব আইটেমের জন্য শেষ করে, আর প্রতিবার একটা নতুন লিস্ট বানায়।') + '</p>' + chips(['1', '2', '3', '4', '5', '6'], ['off', 'on', 'off', 'on', 'off', 'on'])],
      [L('List: then map runs on all survivors', 'List: তারপর টিকে যাওয়া সবার উপর map চলে'), chips(['20', '40', '60'], ['on', 'on', 'on']) + '<p>' + L('Then <code>first()</code> takes 20. We did work on 6 + 3 items to get one answer.', 'এরপর <code>first()</code> নেয় ২০। মাত্র একটা উত্তরের জন্য ৬ + ৩টা আইটেমে কাজ করতে হলো।') + '</p>'],
      [L('Sequence: one item goes all the way through', 'Sequence: একটা আইটেম পুরো পথ পার হয়'), '<p>' + L('<code>asSequence()</code> takes item 1 (fails filter), then item 2 → filter ✓ → map → 20 → first() done. It stops there.', '<code>asSequence()</code> প্রথমে আইটেম ১ নেয় (filter এ ফেল), তারপর আইটেম ২ → filter ✓ → map → ২০ → first() শেষ। ওখানেই থেমে যায়।') + '</p>' + chips(['1 ✗', '2 → 20 ✓', '3', '4', '5', '6'], ['off', 'ok', '', '', '', ''])],
      [L('When to use which', 'কখন কোনটা'), '<p>' + L('Small lists: plain List is simpler and fast. Long chains on big data, or when you stop early: Sequence saves work.', 'ছোট লিস্টে সাধারণ List ই সহজ আর দ্রুত। বড় ডেটায় লম্বা chain হলে, বা মাঝপথে থেমে যেতে চাইলে, Sequence অনেক কাজ বাঁচায়।') + '</p>']
    ]),
    coroutines: {
      html: box(L('structured concurrency: cancel the parent', 'structured concurrency: parent কে cancel করুন'), '<div class="tree" data-t></div><div class="row"><button class="vb pri" type="button" data-c="start">' + L('▶ Start viewModelScope jobs', '▶ viewModelScope এর job গুলো চালু করুন') + '</button><button class="vb" type="button" data-c="cancel">' + L('Leave the screen (cancel scope)', 'স্ক্রিন ছেড়ে যান (scope cancel)') + '</button><button class="vb" type="button" data-c="fail">' + L('One child fails', 'একটা child ফেল করল') + '</button><button class="vb" type="button" data-c="sup" aria-pressed="false">' + L('Use SupervisorJob', 'SupervisorJob ব্যবহার করুন') + '</button></div><p class="cap" data-cap></p>'),
      init: function (el) {
        var kids = [L('load user', 'ইউজার লোড'), L('load orders', 'অর্ডার লোড'), L('load prices', 'দাম লোড')], st = null, sup = false, msg = L('Start the jobs, then try cancelling or failing one.', 'আগে job গুলো চালু করুন, তারপর cancel করে বা একটাকে ফেল করিয়ে দেখুন।');
        function paint() {
          var t = el.querySelector('[data-t]');
          t.innerHTML = '<div class="node parent ' + (st ? (st.parent === 'run' ? 'run' : 'dead') : '') + '">viewModelScope' + (sup ? ' + SupervisorJob' : '') + '</div>' + kids.map(function (k, i) { return '<div class="node ' + (st ? st.k[i] : '') + '">' + k + '</div>'; }).join('');
          el.querySelector('[data-cap]').innerHTML = msg;
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-c]'); if (!b) return;
          var k = b.getAttribute('data-c');
          if (k === 'sup') { sup = !sup; b.setAttribute('aria-pressed', sup ? 'true' : 'false'); st = null; msg = sup ? L('SupervisorJob on: a failing child won’t take its siblings down.', 'SupervisorJob চালু: একটা child ফেল করলেও তার ভাইবোনেরা সাথে পড়ে যাবে না।') : L('Normal Job: one failure cancels the whole family.', 'সাধারণ Job: একটা ফেল করলেই পুরো পরিবার cancel হয়ে যায়।'); }
          if (k === 'start') { st = { parent: 'run', k: ['run', 'run', 'run'] }; msg = L('Three child coroutines run inside the screen’s scope.', 'স্ক্রিনের scope এর ভেতরে তিনটা child coroutine চলছে।'); }
          if (k === 'cancel') { if (!st) st = { parent: 'run', k: ['run', 'run', 'run'] }; st = { parent: 'dead', k: ['dead', 'dead', 'dead'] }; msg = L('The scope was cancelled, so every child stopped. No leaks, no updates to a dead screen.', 'scope cancel হয়ে গেছে, তাই সব child থেমে গেছে। কোনো leak নেই, বন্ধ হয়ে যাওয়া স্ক্রিনে কোনো আপডেটও যায় না।'); }
          if (k === 'fail') {
            if (!st || st.parent !== 'run') st = { parent: 'run', k: ['run', 'run', 'run'] };
            if (sup) { st.k[1] = 'dead'; msg = L('"load orders" failed, but with SupervisorJob the others keep running. Show an error for just that part.', '"অর্ডার লোড" ফেল করেছে, কিন্তু SupervisorJob থাকায় বাকিরা চলতেই থাকে। শুধু ওই অংশটার জন্য একটা error দেখান।'); }
            else { st = { parent: 'dead', k: ['dead', 'dead', 'dead'] }; msg = L('"load orders" failed and cancelled its parent, which cancelled the others too. That’s structured concurrency.', '"অর্ডার লোড" ফেল করে তার parent কে cancel করে দিয়েছে, আর parent বাকিদেরও cancel করে দিয়েছে। এটাই structured concurrency।'); }
          }
          paint();
        });
        paint();
      }
    },
    flow: stepper(L('Flow, StateFlow and SharedFlow: who hears what?', 'Flow, StateFlow আর SharedFlow: কে কী শোনে?'), [
      [L('Cold Flow: starts fresh for each collector', 'Cold Flow: প্রতিটা collector এর জন্য নতুন করে শুরু'), '<p>' + L('Like a video on demand: each viewer starts from the beginning. Two collectors = two network calls.', 'অনেকটা YouTube এর ভিডিওর মতো: যে-ই দেখুক, শুরু থেকে দেখে। দুইটা collector মানে দুইটা network call।') + '</p>' + chips(['collector A: 1 2 3', 'collector B: 1 2 3'], ['on', 'on'])],
      [L('StateFlow: always has a current value', 'StateFlow: সবসময় একটা বর্তমান মান থাকে'), '<p>' + L('Like a scoreboard: a late viewer sees the current score at once, not the history. Perfect for UI state.', 'অনেকটা স্কোরবোর্ডের মতো: দেরিতে আসা দর্শক সাথে সাথে এখনকার স্কোর দেখেন, পুরনো ইতিহাস না। UI state এর জন্য একদম পারফেক্ট।') + '</p>' + chips(['emit 1', 'emit 2', L('late collector gets: 2', 'দেরিতে আসা collector পায়: 2')], ['', '', 'ok'])],
      [L('StateFlow skips repeats', 'StateFlow একই মান বারবার পাঠায় না'), '<p>' + L('Setting the same value twice doesn’t notify anyone again.', 'একই মান দুইবার সেট করলে দ্বিতীয়বার আর কাউকে জানানো হয় না।') + '</p>' + chips(['2', L('2 (skipped)', '2 (বাদ)'), '3'], ['on', 'off', 'on'])],
      [L('SharedFlow: events for whoever is listening', 'SharedFlow: যে এখন শুনছে, event শুধু তার জন্য'), '<p>' + L('Like a live radio: if you weren’t tuned in, you missed it (unless you set replay). Good for one-off events like "show a snackbar".', 'অনেকটা লাইভ রেডিওর মতো: তখন টিউন করা না থাকলে মিস করবেন (যদি না replay সেট করেন)। "snackbar দেখাও" এর মতো একবারের event এর জন্য ভালো।') + '</p>' + chips(['emit "saved!"', L('listener A hears it', 'listener A শুনতে পায়'), L('late listener: nothing', 'দেরিতে আসা listener: কিছুই না')], ['', 'ok', 'off'])]
    ]),
    components: flips(L('the four app components (and fragments)', 'অ্যাপের চারটা component (সাথে fragment)'), [
      ['🖼️', 'Activity', L('An entry point with a window. In modern apps, usually one Activity hosting Compose.', 'নিজের window আছে এমন একটা entry point। এখনকার অ্যাপে সাধারণত একটাই Activity থাকে, আর তার ভেতরে Compose।')],
      ['🧩', 'Fragment', L('A reusable piece of UI with its own lifecycle, inside an Activity. Less needed with Compose.', 'Activity এর ভেতরে UI এর একটা reusable টুকরো, যার নিজের lifecycle আছে। Compose থাকলে এর দরকার কমে যায়।')],
      ['⚙️', 'Service', L('Work without a screen. Long work the user notices (music, navigation) must be a foreground service.', 'স্ক্রিন ছাড়া কাজ। যে লম্বা কাজ ইউজার টের পান (গান, নেভিগেশন), সেটাকে অবশ্যই foreground service হতে হবে।')],
      ['📡', 'BroadcastReceiver', L('Reacts to system or app events, like "boot completed". Must finish quickly.', 'সিস্টেম বা অ্যাপের event এ সাড়া দেয়, যেমন "boot completed"। কাজ দ্রুত শেষ করতে হয়।')],
      ['🗂️', 'ContentProvider', L('Shares data with other apps through a standard interface, like contacts.', 'একটা standard interface দিয়ে অন্য অ্যাপের সাথে ডেটা শেয়ার করে, যেমন contacts।')]
    ]),
    lifecycle: (function () {
      var LC = ['onCreate', 'onStart', 'onResume', L('🔄 rotate: onPause', '🔄 রোটেট: onPause'), 'onStop', 'onDestroy', L('onCreate (new)', 'onCreate (নতুন)'), 'onResume'];
      var N = [
        L('The Activity is created. Set up the UI. The ViewModel is created or reused.', 'Activity তৈরি হলো। এখানে UI সেটআপ করুন। ViewModel নতুন তৈরি হয়, নয়তো আগেরটাই আবার কাজে লাগে।'),
        L('It becomes visible.', 'এটা স্ক্রিনে দেখা যেতে শুরু করে।'),
        L('It’s in front and the user can tap things.', 'এটা এখন সামনে, ইউজার ট্যাপ করতে পারেন।'),
        L('The user rotates the phone. Android starts tearing the old Activity down.', 'ইউজার ফোন ঘুরিয়ে দিলেন। Android পুরনো Activity টা ভেঙে ফেলতে শুরু করে।'),
        L('No longer visible.', 'এখন আর দেখা যায় না।'),
        L('The old Activity is destroyed… but the ViewModel survives the rotation!', 'পুরনো Activity ধ্বংস হয়ে গেল… কিন্তু ViewModel রোটেশন পার হয়েও টিকে আছে!'),
        L('A brand-new Activity is created and gets the same ViewModel back, with its data.', 'একদম নতুন একটা Activity তৈরি হয়, আর ডেটা সহ সেই একই ViewModel ফেরত পায়।'),
        L('Back in front, nothing lost. That’s why screen state lives in the ViewModel.', 'আবার সামনে, কিছুই হারায়নি। এজন্যই স্ক্রিনের state রাখা হয় ViewModel এ।')
      ];
      return stepper(L('the Activity lifecycle (with a rotation)', 'Activity এর lifecycle (একটা রোটেশন সহ)'), LC.map(function (n, k) { return [n, pills(LC, k) + '<p>' + N[k] + '</p>']; }));
    })(),
    'compose-basics': {
      html: box(L('recomposition: who redraws?', 'recomposition: কে আবার আঁকা হয়?'), '<div class="cols"><div class="col" data-a><b>Header("Shop")</b><span class="vhint">' + L('reads nothing that changes', 'বদলায় এমন কিছু পড়ে না') + '</span></div><div class="col" data-b><b>Text("Count: <span data-n>0</span>")</b><span class="vhint">' + L('reads count', 'count পড়ে') + '</span></div><div class="col" data-cc><b>CartBadge(<span data-m>0</span>)</b><span class="vhint">' + L('reads cartSize', 'cartSize পড়ে') + '</span></div></div><div class="row"><button class="vb pri" type="button" data-k="count">count++</button><button class="vb" type="button" data-k="cart">' + L('add to cart', 'কার্টে যোগ করুন') + '</button></div><p class="cap" data-c>' + L('Tap a button and watch which boxes flash.', 'একটা বাটনে ট্যাপ করুন, তারপর দেখুন কোন বক্সগুলো ঝলকে ওঠে।') + '</p>'),
      init: function (el) {
        var n = 0, m = 0;
        function flash(sel) { var x = el.querySelector(sel); x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-k]'); if (!b) return;
          if (b.getAttribute('data-k') === 'count') { n++; el.querySelector('[data-n]').textContent = n; flash('[data-b]'); el.querySelector('[data-c]').innerHTML = L('Only the Text that reads count recomposed. Header and CartBadge were skipped.', 'শুধু যে Text টা count পড়ে, সেটাই recompose হলো। Header আর CartBadge বাদ পড়ল।'); }
          else { m++; el.querySelector('[data-m]').textContent = m; flash('[data-cc]'); el.querySelector('[data-c]').innerHTML = L('Only CartBadge recomposed. Compose redraws just what reads the changed state.', 'শুধু CartBadge recompose হলো। বদলে যাওয়া state যে অংশ পড়ে, Compose শুধু সেটাই আবার আঁকে।'); }
        });
      }
    },
    'compose-advanced': sorter(L('which side-effect API fits?', 'কোন side-effect API মানায়?'), ['LaunchedEffect', 'DisposableEffect', 'derivedStateOf', 'rememberUpdatedState'], [
      ['0', L('Load the user when userId changes', 'userId বদলালে ইউজার লোড করুন'), L('LaunchedEffect(userId). It restarts the coroutine when the key changes.', 'LaunchedEffect(userId)। key বদলালে এটা coroutine টা আবার শুরু করে।')],
      ['1', L('Register a sensor listener and unregister it when the screen leaves', 'একটা sensor listener রেজিস্টার করুন, আর স্ক্রিন চলে গেলে আনরেজিস্টার করুন'), L('DisposableEffect, with onDispose to clean up.', 'DisposableEffect, আর গোছানোর কাজটা onDispose এ।')],
      ['2', L('Show a "scroll to top" button only when the first visible item is past 5', 'প্রথম দেখা যাওয়া আইটেম ৫ পার হলে তবেই "scroll to top" বাটন দেখান'), L('derivedStateOf. It recomposes only when the true/false answer changes, not on every scroll pixel.', 'derivedStateOf। এটা শুধু তখনই recompose করে যখন true/false উত্তরটা বদলায়, স্ক্রলের প্রতিটা pixel এ না।')],
      ['3', L('A long-running timer that should call the latest onTimeout lambda', 'লম্বা সময় ধরে চলা একটা timer, যেটা সবসময় সর্বশেষ onTimeout lambda কল করবে'), L('rememberUpdatedState, so the effect doesn’t restart but still uses the newest lambda.', 'rememberUpdatedState, তাহলে effect আবার শুরু হয় না, কিন্তু সবচেয়ে নতুন lambda টাই ব্যবহার করে।')]
    ]),
    architecture: layers([['UI (Compose)', L('screens', 'স্ক্রিন')], ['ViewModel', 'StateFlow'], ['Repository', L('one source of truth', 'ডেটার একমাত্র উৎস')], ['Room', L('local DB', 'লোকাল DB')], ['Retrofit', 'API']]),
    hilt: sorter(L('which Hilt scope?', 'কোন Hilt scope?'), ['@Singleton', '@ViewModelScoped', '@ActivityScoped', L('No scope', 'কোনো scope না')], [
      ['0', L('The OkHttpClient and Room database', 'OkHttpClient আর Room database'), L('@Singleton. Expensive, shared by the whole app.', '@Singleton। বানাতে খরচ বেশি, পুরো অ্যাপ মিলে একটাই ব্যবহার করে।')],
      ['1', L('A helper that holds state for one ViewModel', 'একটা ViewModel এর state ধরে রাখে এমন helper'), L('@ViewModelScoped. Lives as long as that ViewModel.', '@ViewModelScoped। ওই ViewModel যতক্ষণ বাঁচে, এটাও ততক্ষণ।')],
      ['2', L('Something that needs the current Activity, like a permission helper', 'বর্তমান Activity লাগে এমন কিছু, যেমন permission helper'), L('@ActivityScoped. Careful: it dies on rotation.', '@ActivityScoped। সাবধান: রোটেশনে এটা মরে যায়।')],
      ['3', L('A cheap, stateless formatter', 'সস্তা, state ছাড়া একটা formatter'), L('No scope. A new instance each time is fine and avoids holding memory.', 'কোনো scope না। প্রতিবার নতুন instance হলেও সমস্যা নেই, আর এতে মেমোরি আটকে থাকে না।')]
    ]),
    data: sorter(L('where should this data live?', 'এই ডেটা কোথায় রাখবেন?'), ['DataStore', 'Room', 'EncryptedSharedPreferences / Keystore', L('A file', 'একটা ফাইল')], [
      ['0', L('Dark mode on or off', 'Dark mode চালু না বন্ধ'), L('DataStore. Small key-value settings, read as a Flow.', 'DataStore। ছোট key-value সেটিং, Flow হিসেবে পড়া যায়।')],
      ['2', L('The refresh token', 'refresh token'), L('Encrypted storage backed by the Keystore. Never plain preferences.', 'Keystore এর ওপর ভর করা encrypted storage। সাধারণ preferences এ কখনোই না।')],
      ['1', L('20,000 orders you search and filter', '২০,০০০ অর্ডার, যেগুলো সার্চ আর ফিল্টার করবেন'), L('Room. Queries, indexes, Flow support and migrations.', 'Room। query, index, Flow সাপোর্ট আর migration, সবই আছে।')],
      ['3', L('A downloaded PDF receipt', 'ডাউনলোড করা একটা PDF রিসিট'), L('A file in app storage, with its path in Room.', 'অ্যাপের storage এ একটা ফাইল, আর তার path রাখুন Room এ।')]
    ]),
    background: sorter(L('which background tool?', 'কোন background টুল?'), ['WorkManager', 'Foreground service', 'viewModelScope', 'Exact alarm'], [
      ['0', L('Upload crash logs sometime today, even after a reboot', 'আজকের মধ্যে কোনো এক সময় crash log আপলোড করুন, ফোন রিবুট হলেও'), L('WorkManager. Guaranteed, deferrable work with constraints like "on Wi-Fi".', 'WorkManager। এমন কাজ যেটা নিশ্চিতভাবে হবে, পরে করলেও চলে, সাথে "Wi-Fi থাকলে" এর মতো শর্ত দেওয়া যায়।')],
      ['1', L('Play music while the screen is off', 'স্ক্রিন বন্ধ থাকা অবস্থায় গান চালান'), L('A foreground service with a notification. The user knows it’s running.', 'notification সহ একটা foreground service। ইউজার জানেন যে এটা চলছে।')],
      ['2', L('Load the orders for the screen the user is looking at', 'ইউজার যে স্ক্রিন দেখছেন, তার অর্ডারগুলো লোড করুন'), L('viewModelScope. Tied to the screen; cancels when the user leaves.', 'viewModelScope। স্ক্রিনের সাথে বাঁধা, ইউজার চলে গেলেই cancel হয়ে যায়।')],
      ['3', L('Ring an alarm clock at exactly 6:30', 'ঠিক ৬:৩০ এ একটা অ্যালার্ম বাজান'), L('An exact alarm (needs the special permission on newer Android). WorkManager can’t promise exact times.', 'একটা exact alarm (নতুন Android এ এর জন্য বিশেষ permission লাগে)। WorkManager একদম কাঁটায় কাঁটায় সময়ের কথা দিতে পারে না।')]
    ]),
    navigation: backstack([L('🏠 Home', '🏠 হোম'), L('🛍️ Products', '🛍️ প্রোডাক্ট'), L('📦 Details', '📦 বিস্তারিত'), L('🛒 Cart', '🛒 কার্ট'), L('💳 Checkout', '💳 চেকআউট')]),
    performance: lazyList('Column + forEach', 'LazyColumn'),
    testing: sorter(L('which kind of test catches this?', 'কোন ধরনের টেস্ট এটা ধরবে?'), ['Local unit test', 'Compose UI test', 'Instrumented / end-to-end'], [
      ['0', L('The ViewModel emits an error state when the repository throws', 'repository exception ছুড়লে ViewModel একটা error state emit করে'), L('Local unit test with a fake repository and a test dispatcher. Runs on your laptop in seconds.', 'fake repository আর test dispatcher দিয়ে local unit test। আপনার ল্যাপটপেই কয়েক সেকেন্ডে চলে।')],
      ['1', L('Tapping "Add" shows the item in the list', '"Add" এ ট্যাপ করলে আইটেমটা লিস্টে দেখা যায়'), L('Compose UI test with createComposeRule and a fake ViewModel.', 'createComposeRule আর একটা fake ViewModel দিয়ে Compose UI test।')],
      ['2', L('A Room migration keeps real users’ data', 'Room migration এর পরেও আসল ইউজারদের ডেটা ঠিক থাকে'), L('Instrumented test on a device or emulator, with MigrationTestHelper.', 'MigrationTestHelper দিয়ে ডিভাইস বা emulator এ instrumented test।')],
      ['0', L('Price formatting for 1,234.5 taka', '১,২৩৪.৫ টাকার দাম ফরম্যাট করা'), L('Local unit test. Pure logic.', 'Local unit test। শুধুই logic।')],
      ['2', L('Log in, buy, and see the receipt', 'লগ ইন করুন, কিনুন, তারপর রিসিট দেখুন'), L('End-to-end on a device. Slow, so only a few of these.', 'ডিভাইসে end-to-end টেস্ট। ধীরগতির, তাই এমন টেস্ট অল্প কয়েকটাই রাখুন।')]
    ]),
    drills: drillTimer([
      L('What survives a rotation, and why?', 'রোটেশনের পরেও কী টিকে থাকে, আর কেন?'),
      L('Explain launch vs async in coroutines.', 'coroutine এ launch আর async এর পার্থক্য বুঝিয়ে বলুন।'),
      L('StateFlow or SharedFlow for a one-off event? Why?', 'একবারের event এর জন্য StateFlow না SharedFlow? কেন?'),
      L('How does recomposition decide what to redraw?', 'কী আবার আঁকতে হবে, recomposition সেটা কীভাবে ঠিক করে?'),
      L('Walk me through how Hilt creates a ViewModel.', 'Hilt কীভাবে একটা ViewModel তৈরি করে, ধাপে ধাপে বলুন।'),
      L('How would you make a feed of 10,000 items smooth?', '১০,০০০ আইটেমের একটা feed কীভাবে smooth করবেন?'),
      L('WorkManager or a foreground service for a big upload?', 'বড় একটা আপলোডের জন্য WorkManager না foreground service?'),
      L('How do you keep an app working offline?', 'অফলাইনেও একটা অ্যাপ কীভাবে চালু রাখবেন?'),
      L('Design an offline-first POS app for Android.', 'Android এর জন্য একটা offline-first POS অ্যাপ ডিজাইন করুন।'),
      L('How do you find and fix a memory leak?', 'memory leak কীভাবে খুঁজে বের করে ঠিক করবেন?')
    ])
  };

  var map = guide === 'kotlin' ? K : F;
  [].slice.call(document.querySelectorAll('article[data-id]')).forEach(function (art) {
    var v = map[art.getAttribute('data-id')]; if (!v) return;
    var learn = art.querySelector('section.learn'); if (!learn) return;
    var el = document.createElement('div'); el.className = 'vz'; el.innerHTML = v.html;
    var first = learn.querySelector(':scope > p');
    if (first) first.after(el); else learn.prepend(el);
    try { v.init && v.init(el); } catch (e) { if (window.console) console.error(e); }
  });
})();

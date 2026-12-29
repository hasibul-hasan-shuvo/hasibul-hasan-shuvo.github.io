// Interactive visuals for the Flutter and Android interview guides: one per topic.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var guide = document.body.getAttribute('data-viz');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function box(title, inner, score) { return '<div class="vz-h"><span class="lv">' + title + '</span>' + (score ? '<span class="sc" data-sc></span>' : '') + '</div>' + inner; }

  // ---------- generic builders ----------
  function stepper(title, steps) {
    return {
      html: box(title, steps.map(function (s) { return '<div class="stp"><h4>' + s[0] + '</h4>' + s[1] + '</div>'; }).join('') +
        '<div class="row"><button class="vb" type="button" data-s="b">← Back</button><button class="vb pri" type="button" data-s="n">Next →</button><button class="vb" type="button" data-s="p">▶ Play</button><span class="vhint" data-cnt></span><span class="dots">' + steps.map(function () { return '<i></i>'; }).join('') + '</span></div>'),
      init: function (el) {
        var st = [].slice.call(el.querySelectorAll('.stp')), i = 0, t = null;
        function show(n) {
          i = Math.max(0, Math.min(st.length - 1, n));
          st.forEach(function (s, k) { s.classList.toggle('on', k === i); });
          [].slice.call(el.querySelectorAll('.dots i')).forEach(function (d, k) { d.className = k === i ? 'on' : (k < i ? 'past' : ''); });
          el.querySelector('[data-cnt]').textContent = 'step ' + (i + 1) + ' of ' + st.length;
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
        function paint() { sc.textContent = right + ' of ' + n + ' right' + (done === n ? (right === n ? ' · perfect! 🎉' : ' · nice try') : ''); }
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
        return '<button class="flip" type="button" aria-pressed="false"><span class="fin"><span class="ff"><span class="ic">' + c[0] + '</span><b>' + c[1] + '</b><small>tap to flip</small></span><span class="fb">' + c[2] + '</span></span></button>';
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
    return stepper('your interview day, round by round', [
      ['📞 1. Screening call', '<p>About 30 minutes. Who you are, what you built, why this job. Have a two-minute story ready about your best project.</p>' + pills(['screening', 'technical', 'coding', 'system design'], 0)],
      ['🧠 2. Technical round', '<p>Concept questions on ' + stack + '. Answer with a definition, a tiny example and a trade-off.</p>' + pills(['screening', 'technical', 'coding', 'system design'], 1)],
      ['⌨️ 3. Coding round', '<p>Build a small screen or solve a problem while talking out loud. Clear thinking beats a perfect answer.</p>' + pills(['screening', 'technical', 'coding', 'system design'], 2)],
      ['🏗️ 4. System design (senior roles)', '<p>Design a whole app, like a chat or an offline POS. Ask questions first, then draw layers and data flow.</p>' + pills(['screening', 'technical', 'coding', 'system design'], 3)]
    ]);
  }
  function layers(names) {
    var notes = ['The user taps a button. The screen only sends an event; it never talks to the network.', 'The ViewModel decides what happens and holds the screen state.', 'The repository is the one place that knows where data lives.', 'It reads the local database first, so the screen shows something instantly…', '…then asks the API for fresh data and saves it locally.', 'The new data flows back up. The screen redraws. Each layer only knows the one below it.'];
    return stepper('follow one tap through the layers', notes.map(function (n, k) {
      var hl = [0, 1, 2, 3, 3, 0][k], hl2 = k === 4 ? 4 : -1;
      return [['1. Tap', '2. Decide', '3. Ask the repository', '4. Local first', '5. Then the network', '6. Back up to the screen'][k],
        '<p>' + n + '</p>' + cols(names.map(function (nm, j) { return [nm[0], '<span class="vhint">' + nm[1] + '</span>', j === hl || j === hl2]; }))];
    }));
  }
  function backstack(screens) {
    return {
      html: box('the back stack: push and pop', '<div class="vstack" data-st></div><div class="row"><button class="vb pri" type="button" data-n="push">Push next screen</button><button class="vb" type="button" data-n="pop">← Back (pop)</button><button class="vb" type="button" data-n="replace">Replace top</button><button class="vb" type="button" data-n="clear">Log out (clear stack)</button></div><p class="cap" data-c></p>'),
      init: function (el) {
        var st = [screens[0]], i = 1, msg = 'Push screens on, pop them off. The top card is what the user sees.';
        function paint() {
          el.querySelector('[data-st]').innerHTML = st.map(function (s, k) { return '<div class="card' + (k === st.length - 1 ? ' top' : '') + '">' + s + '</div>'; }).join('');
          el.querySelector('[data-c]').textContent = msg;
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-n]'); if (!b) return;
          var k = b.getAttribute('data-n');
          if (k === 'push') { if (st.length >= 5) { msg = 'Deep enough! Real apps rarely need more.'; } else { st.push(screens[i % screens.length]); i++; msg = 'Pushed. The old screen is still alive underneath, keeping its state.'; } }
          if (k === 'pop') { if (st.length > 1) { st.pop(); msg = 'Popped. The screen below comes back exactly as it was.'; } else msg = 'Only one screen left: back would leave the app.'; }
          if (k === 'replace') { st[st.length - 1] = screens[i % screens.length]; i++; msg = 'Replaced. Back won’t return to the old screen, handy after a login.'; }
          if (k === 'clear') { st = ['🔐 Login']; msg = 'Cleared. After log out, back must not reveal private screens.'; }
          paint();
        });
        paint();
      }
    };
  }
  function lazyList(eager, lazy) {
    return {
      html: box('how many rows get built?', '<label class="f">items in the list: <b data-v></b><input type="range" min="10" max="10000" step="10" value="500" data-r></label><div class="bars"><div class="vbar"><span><code>' + eager + '</code></span><span class="tr"><i data-a style="background:var(--bad)"></i></span><span data-av></span></div><div class="vbar"><span><code>' + lazy + '</code></span><span class="tr"><i data-b style="background:var(--ok)"></i></span><span data-bv></span></div></div><p class="cap" data-c></p>'),
      init: function (el) {
        function paint() {
          var n = Number(el.querySelector('[data-r]').value), vis = Math.min(n, 14);
          el.querySelector('[data-v]').textContent = n.toLocaleString('en');
          el.querySelector('[data-a]').style.width = '100%'; el.querySelector('[data-av]').textContent = n.toLocaleString('en');
          el.querySelector('[data-b]').style.width = Math.max(1, vis / n * 100) + '%'; el.querySelector('[data-bv]').textContent = vis;
          var mb = (n * 0.004).toFixed(1);
          el.querySelector('[data-c]').textContent = 'The eager list builds all ' + n.toLocaleString('en') + ' rows up front (roughly ' + mb + ' MB of widgets). The lazy one builds only the ~' + vis + ' on screen, and builds more as you scroll.';
        }
        el.addEventListener('input', paint); paint();
      }
    };
  }
  function drillTimer(qs) {
    return {
      html: box('practise: answer out loud in 2 minutes', '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50" data-fg stroke-dasharray="314.16" stroke-dashoffset="0"/><text x="60" y="68" text-anchor="middle" data-tt>2:00</text></svg><div style="flex:1;min-width:220px"><p data-q style="font-size:17px;font-weight:600">Press "New question" to start.</p><p class="vhint">Definition → small example → trade-off. Stop when the ring runs out.</p></div></div><div class="row"><button class="vb pri" type="button" data-d="new">🎲 New question</button><button class="vb" type="button" data-d="stop">Stop</button></div>'),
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
            el.querySelector('[data-q]').textContent = qs[k]; left = 120; draw();
            t = setInterval(function () { left--; draw(); if (left <= 0) { clearInterval(t); t = null; el.querySelector('[data-tt]').textContent = '✓'; } }, 1000);
          }
        });
        draw();
      }
    };
  }

  // ---------- Flutter ----------
  var F = {
    start: rounds('Dart and Flutter'),
    'dart-basics': sorter('does this compile? (null safety)', ['✅ Compiles', '❌ Error'], [
      ['1', '<code>String name = null;</code>', 'Error. A plain <code>String</code> can never be null. That’s the whole point of null safety.'],
      ['0', '<code>String? name = null;</code>', 'Compiles. The <code>?</code> says "this may be empty".'],
      ['1', '<code>String? name; print(name.length);</code>', 'Error. Dart makes you handle the empty case first: <code>name?.length</code> or a null check.'],
      ['0', '<code>final count = 3; // type is int</code>', 'Compiles. Dart works out the type for you, and <code>final</code> means it’s set once.'],
      ['1', '<code>const now = DateTime.now();</code>', 'Error. <code>const</code> must be known when compiling, and the time is only known when the app runs. Use <code>final</code>.']
    ]),
    'dart-functions': stepper('a collection pipeline, one step at a time', [
      ['Start with a list', '<pre class="mini">final prices = [120, 45, 300, 80, 999, 15];</pre>' + chips(['120', '45', '300', '80', '999', '15'])],
      ['.where((p) => p >= 80)', '<p>Keep only what passes the test.</p>' + chips(['120', '45', '300', '80', '999', '15'], ['on', 'off', 'on', 'on', 'on', 'off'])],
      ['.map((p) => p * 2)', '<p>Change every item that survived.</p>' + chips(['240', '600', '160', '1998'], ['on', 'on', 'on', 'on'])],
      ['.take(3).toList()', '<p>Iterables are lazy: nothing really runs until you ask for a result like <code>toList()</code>.</p>' + chips(['240', '600', '160'], ['ok', 'ok', 'ok'])]
    ]),
    'dart-oop': flips('class tools: tap to see when to use each', [
      ['🏛️', 'abstract class', 'A shared base with some code filled in. Use it when subclasses share behaviour.'],
      ['📜', 'interface (implements)', 'A promise of what methods exist, no code shared. Great for swapping a real API with a fake in tests.'],
      ['🧩', 'mixin (with)', 'A bag of behaviour you can add to many unrelated classes, like <code>TickerProviderStateMixin</code>.'],
      ['➕', 'extension', 'Adds methods to a type you don’t own, like <code>"hi".capitalize()</code>.'],
      ['🏭', 'factory constructor', 'A constructor that can return a cached object or a subclass, like <code>fromJson</code>.'],
      ['🧊', 'const constructor', 'Creates one shared, frozen object. <code>const Text("Hi")</code> is reused instead of rebuilt.']
    ]),
    dart3: stepper('sealed classes: the compiler has your back', [
      ['You define the only possible states', '<pre class="mini">sealed class Payment {}\nclass Paid extends Payment {}\nclass Failed extends Payment { final String why; ... }</pre>'],
      ['A switch handles every case', '<pre class="mini">final text = switch (p) {\n  Paid() =&gt; "Thank you!",\n  Failed(:final why) =&gt; "Failed: $why",\n};  // ✅ compiles</pre>' + chips(['Paid ✓', 'Failed ✓'], ['ok', 'ok'])],
      ['Someone adds a new state…', '<pre class="mini">class Refunded extends Payment {}</pre>' + chips(['Paid ✓', 'Failed ✓', 'Refunded ?'], ['ok', 'ok', 'bad'])],
      ['…and the build fails until it’s handled 🎉', '<p>Every switch that forgot <code>Refunded</code> becomes a compile error, not a bug a customer finds. That’s why sealed classes are perfect for UI states.</p>' + chips(['Paid ✓', 'Failed ✓', 'Refunded ✓'], ['ok', 'ok', 'ok'])]
    ]),
    async: (function () {
      var code = '<pre class="mini">print("A");\nFuture(() =&gt; print("B"));\nscheduleMicrotask(() =&gt; print("C"));\nprint("D");</pre>';
      function q(stack, micro, ev, out, h) { return [h[0], code + '<p>' + h[1] + '</p>' + cols([['running now', stack, !!stack], ['microtask queue', micro, !!micro], ['event queue', ev, !!ev], ['printed', '<b style="font-size:18px">' + out + '</b>', false]])]; }
      return stepper('predict the print order: the event loop', [
        q('<span class="chip on">print A</span>', '', '', 'A', ['Line 1 runs right away', 'Normal code runs straight through first.']),
        q('', '', '<span class="chip">B</span>', 'A', ['Future goes to the back of the line', 'A <code>Future(...)</code> joins the event queue. It must wait.']),
        q('', '<span class="chip">C</span>', '<span class="chip">B</span>', 'A', ['Microtask gets a fast lane', '<code>scheduleMicrotask</code> joins the microtask queue, which always goes first.']),
        q('<span class="chip on">print D</span>', '<span class="chip">C</span>', '<span class="chip">B</span>', 'A D', ['The last normal line runs', 'Only now is the current code finished.']),
        q('<span class="chip on">C</span>', '', '<span class="chip">B</span>', 'A D C', ['Empty the microtasks first', 'Before any event, every microtask runs.']),
        q('<span class="chip on">B</span>', '', '', 'A D C B', ['Finally the event queue', 'Answer: A, D, C, B. Interviewers love this one.'])
      ]);
    })(),
    'streams-isolates': {
      html: box('why heavy work belongs on another isolate', '<div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div class="spin" data-sp></div><div style="flex:1;min-width:220px"><p class="cap" style="text-align:left" data-c>This spinner is your UI. Keep it moving!</p></div></div><div class="row"><button class="vb" type="button" data-w="main">Parse 20 MB JSON on the main isolate</button><button class="vb pri" type="button" data-w="iso">Parse it with Isolate.run</button></div>'),
      init: function (el) {
        var sp = el.querySelector('[data-sp]'), c = el.querySelector('[data-c]'), busy = false;
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-w]'); if (!b || busy) return; busy = true;
          if (b.getAttribute('data-w') === 'main') { sp.classList.add('frozen'); c.textContent = '🥶 Frozen! The main isolate is busy parsing, so it can’t draw frames. Users see a stuck screen.'; setTimeout(function () { sp.classList.remove('frozen'); c.textContent = 'Done, after a long freeze. That’s jank.'; busy = false; }, 2200); }
          else { c.textContent = '😌 Still smooth. Another isolate does the parsing with its own memory, and sends back the result.'; setTimeout(function () { c.textContent = '✓ Parsed, and the UI never stopped. Use Isolate.run (or compute) for big JSON, images and crypto.'; busy = false; }, 2200); }
        });
      }
    },
    'widgets-trees': stepper('three trees: blueprint, manager, painter', [
      ['Widget: the blueprint', '<p>Cheap, short-lived descriptions. You make new ones on every build. Think of a recipe card.</p>' + cols([['widget', '<span class="chip on">Text("3")</span>', true], ['element', '<span class="chip">TextElement</span>'], ['render object', '<span class="chip">RenderParagraph</span>']])],
      ['Element: the manager', '<p>Long-lived. It holds state and remembers where each widget sits in the tree.</p>' + cols([['widget', '<span class="chip">Text("3")</span>'], ['element', '<span class="chip on">TextElement</span>', true], ['render object', '<span class="chip">RenderParagraph</span>']])],
      ['RenderObject: the painter', '<p>Expensive. Does layout and painting. Flutter tries hard to reuse it.</p>' + cols([['widget', '<span class="chip">Text("3")</span>'], ['element', '<span class="chip">TextElement</span>'], ['render object', '<span class="chip on">RenderParagraph</span>', true]])],
      ['setState → new widget, same element', '<p>The new blueprint <code>Text("4")</code> has the same type and key, so the element stays and just updates the painter. Nothing is rebuilt from scratch.</p>' + cols([['widget', '<span class="chip on">Text("4") new</span>', true], ['element', '<span class="chip ok">kept ✓</span>'], ['render object', '<span class="chip ok">updated ✓</span>']])]
    ]),
    'lifecycle-keys': (function () {
      var L = ['createState', 'initState', 'didChangeDependencies', 'build', 'setState → build', 'didUpdateWidget', 'deactivate', 'dispose'];
      var N = ['Flutter creates the State object once.', 'Runs once. Start controllers and subscriptions here.', 'Runs after initState, and when an InheritedWidget (like Theme) changes.', 'Runs many times. Keep it fast and side-effect free.', 'You changed something. build runs again.', 'The parent rebuilt with new settings for this widget. Compare old and new.', 'Removed from the tree, maybe moved somewhere else (with a GlobalKey).', 'Gone for good. Cancel and dispose everything you started.'];
      return stepper('the StatefulWidget lifecycle', L.map(function (n, k) { return [n + '()', pills(L, k) + '<p>' + N[k] + '</p>']; }));
    })(),
    layout: {
      html: box('constraints go down, sizes go up', '<label class="f">parent width: <b data-pv></b><input type="range" min="120" max="420" value="360" data-pw></label><div class="row"><button class="vb" type="button" data-m="loose" aria-pressed="true">Inside a Center (loose)</button><button class="vb" type="button" data-m="tight" aria-pressed="false">Directly in the parent (tight)</button></div><div class="lay-parent" data-p><div class="lay-child" data-ch>child</div></div><pre class="mini" data-code></pre><p class="cap" data-c></p>'),
      init: function (el) {
        var mode = 'loose';
        function paint() {
          var pw = Number(el.querySelector('[data-pw]').value), want = 300, got = mode === 'tight' ? pw : Math.min(want, pw);
          el.querySelector('[data-pv]').textContent = pw + ' px';
          var p = el.querySelector('[data-p]'); p.style.width = pw + 'px'; p.classList.toggle('tight', mode === 'tight');
          var ch = el.querySelector('[data-ch]'); ch.style.width = (mode === 'tight' ? pw - 4 : got) + 'px'; ch.textContent = 'wants 300 · got ' + got;
          el.querySelector('[data-code]').textContent = mode === 'tight' ? 'SizedBox(width: ' + pw + ', height: 120,\n  child: Container(width: 300))' : 'SizedBox(width: ' + pw + ', height: 120,\n  child: Center(child: Container(width: 300)))';
          el.querySelector('[data-c]').textContent = mode === 'tight' ? 'Tight: the parent says "be exactly ' + pw + ' px". The child’s width: 300 is ignored. This surprises everyone once.' : (pw < want ? 'Loose, but the parent is narrower than 300, so the child is squeezed to ' + pw + ' px. A parent always wins.' : 'Loose: Center says "up to ' + pw + ' px". The child picks 300 and Center places it.');
          el.querySelectorAll('[data-m]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === mode ? 'true' : 'false'); });
        }
        el.addEventListener('input', paint);
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) { mode = b.getAttribute('data-m'); paint(); } });
        paint();
      }
    },
    navigation: backstack(['🏠 Home', '🛍️ Product list', '📦 Product details', '🛒 Cart', '💳 Checkout']),
    state: sorter('which tool fits this state?', ['setState', 'Riverpod / Provider', 'Bloc'], [
      ['0', 'A checkbox that only this one widget cares about', 'setState. Local, simple state needs nothing fancier.'],
      ['1', 'The cart total, shown on three different screens', 'Riverpod or Provider. Shared state that several screens read and rebuild from.'],
      ['2', 'A payment flow with many events, strict states and an audit log of every step', 'Bloc fits well: events in, states out, easy to log and test every transition. Riverpod can do it too; say why you chose.'],
      ['0', 'Whether a password field shows or hides its text', 'setState. It lives and dies with that one field.'],
      ['1', 'The logged-in user, needed across the whole app', 'Riverpod or Provider. App-wide state with easy dependency injection.']
    ]),
    architecture: layers([['UI', 'widgets'], ['ViewModel', 'state + logic'], ['Repository', 'one source of truth'], ['Local DB', 'Drift / sqflite'], ['API', 'http / dio']]),
    data: sorter('where should this data live?', ['SharedPreferences', 'Secure storage', 'SQLite (Drift)', 'A file'], [
      ['0', 'Dark mode on or off', 'SharedPreferences. A small, non-secret setting.'],
      ['1', 'The login token', 'Secure storage (Keychain / Keystore). Never plain preferences.'],
      ['2', '20,000 orders you search and filter', 'SQLite with Drift or sqflite. Queries, indexes, transactions.'],
      ['3', 'A 4 MB receipt PDF you downloaded', 'A file in the app’s documents folder, with its path saved in the database.']
    ]),
    performance: lazyList('ListView(children: …)', 'ListView.builder'),
    platform: stepper('a platform channel call, step by step', [
      ['1. Dart asks', '<pre class="mini">final level = await channel.invokeMethod&lt;int&gt;("battery");</pre>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'r', t: '"battery"', lg: 1 })],
      ['2. The message is encoded', '<p>The standard codec turns the method name and arguments into bytes. Only simple types cross: numbers, strings, lists, maps.</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'r', t: '0x0A 0x62…' })],
      ['3. Native code does the work', '<p>On the platform’s main thread, so slow work should move to a background thread there.</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { rg: 1 })],
      ['4. The reply comes back', '<p>Dart gets <code>87</code>, or a <code>PlatformException</code> if something failed. Always handle that case.</p>' + scene(['🎯', 'Dart'], ['🤖', 'Kotlin / Swift'], { d: 'l', t: '87', lg: 1 })]
    ]),
    animations: {
      html: box('feel the curves', '<div class="row"><button class="vb" type="button" data-cv="linear" aria-pressed="false">Curves.linear</button><button class="vb" type="button" data-cv="cubic-bezier(.42,0,1,1)" aria-pressed="false">easeIn</button><button class="vb" type="button" data-cv="cubic-bezier(0,0,.58,1)" aria-pressed="true">easeOut</button><button class="vb" type="button" data-cv="cubic-bezier(.4,0,.2,1)" aria-pressed="false">fastOutSlowIn</button><button class="vb" type="button" data-cv="cubic-bezier(.34,1.56,.64,1)" aria-pressed="false">easeOutBack</button></div><label class="f">duration: <b data-dv></b><input type="range" min="150" max="1500" step="50" value="450" data-du></label><div class="track"><div class="ball" data-ball></div></div><div class="row"><button class="vb pri" type="button" data-go>▶ Animate</button></div><pre class="mini" data-code></pre><p class="cap" data-c></p>'),
      init: function (el) {
        var curve = 'cubic-bezier(0,0,.58,1)', name = 'easeOut', at = false;
        function code() {
          var d = el.querySelector('[data-du]').value; el.querySelector('[data-dv]').textContent = d + ' ms';
          el.querySelector('[data-code]').textContent = 'AnimatedAlign(\n  duration: const Duration(milliseconds: ' + d + '),\n  curve: Curves.' + name + ',\n  alignment: moved ? Alignment.centerRight : Alignment.centerLeft,\n  child: const Ball(),\n)';
          el.querySelector('[data-c]').textContent = Number(d) < 200 ? 'Too fast to notice.' : Number(d) > 900 ? 'Feels slow. Most UI motion lives between 200 and 500 ms.' : 'A comfortable speed for most UI motion.';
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
    testing: sorter('which kind of test catches this?', ['Unit', 'Widget', 'Integration'], [
      ['0', 'The tax on 3 lattes is calculated correctly', 'Unit test. Pure logic, runs in milliseconds.'],
      ['1', 'Tapping "Add" shows the item in the cart list', 'Widget test. One screen, fake data, no real device needed.'],
      ['2', 'Log in, buy something, and see the receipt on a real phone', 'Integration test. The whole app, end to end. Slow, so keep only a few.'],
      ['1', 'The error message appears when the API fails', 'Widget test with a fake repository that throws.'],
      ['0', 'An order sent twice with the same key is only saved once', 'Unit test on the repository with an in-memory database.']
    ]),
    drills: drillTimer(['What happens when you call setState?', 'Explain the difference between StatelessWidget and StatefulWidget.', 'How does the event loop decide what runs next?', 'When would you use a GlobalKey?', 'How would you make a list of 10,000 items smooth?', 'Riverpod or Bloc for a POS app? Defend your choice.', 'How do you keep an app working offline?', 'Walk me through how you would debug jank.', 'What is a BuildContext, really?', 'Design an image-heavy feed for cheap phones.'])
  };

  // ---------- Android / Kotlin ----------
  var K = {
    start: rounds('Kotlin and Android'),
    'kotlin-basics': sorter('null safety: what happens?', ['✅ Compiles, safe', '⚠️ Compiles, may crash', '❌ Won’t compile'], [
      ['2', '<code>val name: String = null</code>', 'Won’t compile. A plain <code>String</code> can’t hold null.'],
      ['0', '<code>val len = name?.length ?: 0</code>', 'Safe. <code>?.</code> skips when null, <code>?:</code> gives a default.'],
      ['1', '<code>val len = name!!.length</code>', 'Compiles, but crashes with NullPointerException if name is null. Avoid <code>!!</code> in real code.'],
      ['2', '<code>val count = 3; count = 4</code>', 'Won’t compile. <code>val</code> can’t be reassigned. Use <code>var</code> if it must change.'],
      ['0', '<code>if (name != null) println(name.length)</code>', 'Safe. Smart cast: inside the if, Kotlin knows it isn’t null.']
    ]),
    functions: flips('scope functions: tap to see when to use each', [
      ['🔎', 'let', 'Run code only if something isn’t null: <code>user?.let { show(it) }</code>. Returns the lambda result.'],
      ['🛠️', 'apply', 'Configure an object and get the object back: <code>Paint().apply { color = RED }</code>.'],
      ['👀', 'also', 'Do something extra (like logging) and pass the same object on.'],
      ['🏃', 'run', 'Compute a value using an object’s members, returns the result.'],
      ['🤝', 'with', 'Like run, but the object goes in as an argument: <code>with(binding) { title.text = "Hi" }</code>.']
    ]),
    oop: flips('Kotlin’s special classes', [
      ['📦', 'data class', 'Holds data. You get equals, hashCode, toString and copy for free.'],
      ['🔒', 'sealed class / interface', 'A closed set of types. <code>when</code> must handle all of them, perfect for UI states.'],
      ['1️⃣', 'object', 'A single instance, created lazily. Good for stateless helpers.'],
      ['🔢', 'enum class', 'A fixed list of constants, each the same shape.'],
      ['📜', 'interface', 'A contract, can have default methods. Swap real and fake in tests.'],
      ['🎁', 'value class', 'Wraps one value with no runtime cost, like <code>OrderId(String)</code>, so you can’t mix up ids.']
    ]),
    collections: stepper('List vs Sequence: eager vs lazy', [
      ['The pipeline', '<pre class="mini">listOf(1, 2, 3, 4, 5, 6)\n  .filter { it % 2 == 0 }\n  .map { it * 10 }\n  .first()</pre>'],
      ['List: filter runs on everything first', '<p>A list finishes each step for all items, making a new list each time.</p>' + chips(['1', '2', '3', '4', '5', '6'], ['off', 'on', 'off', 'on', 'off', 'on'])],
      ['List: then map runs on all survivors', chips(['20', '40', '60'], ['on', 'on', 'on']) + '<p>Then <code>first()</code> takes 20. We did work on 6 + 3 items to get one answer.</p>'],
      ['Sequence: one item goes all the way through', '<p><code>asSequence()</code> takes item 1 (fails filter), then item 2 → filter ✓ → map → 20 → first() done. It stops there.</p>' + chips(['1 ✗', '2 → 20 ✓', '3', '4', '5', '6'], ['off', 'ok', '', '', '', ''])],
      ['When to use which', '<p>Small lists: plain List is simpler and fast. Long chains on big data, or when you stop early: Sequence saves work.</p>']
    ]),
    coroutines: {
      html: box('structured concurrency: cancel the parent', '<div class="tree" data-t></div><div class="row"><button class="vb pri" type="button" data-c="start">▶ Start viewModelScope jobs</button><button class="vb" type="button" data-c="cancel">Leave the screen (cancel scope)</button><button class="vb" type="button" data-c="fail">One child fails</button><button class="vb" type="button" data-c="sup" aria-pressed="false">Use SupervisorJob</button></div><p class="cap" data-cap></p>'),
      init: function (el) {
        var kids = ['load user', 'load orders', 'load prices'], st = null, sup = false, msg = 'Start the jobs, then try cancelling or failing one.';
        function paint() {
          var t = el.querySelector('[data-t]');
          t.innerHTML = '<div class="node parent ' + (st ? (st.parent === 'run' ? 'run' : 'dead') : '') + '">viewModelScope' + (sup ? ' + SupervisorJob' : '') + '</div>' + kids.map(function (k, i) { return '<div class="node ' + (st ? st.k[i] : '') + '">' + k + '</div>'; }).join('');
          el.querySelector('[data-cap]').textContent = msg;
        }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-c]'); if (!b) return;
          var k = b.getAttribute('data-c');
          if (k === 'sup') { sup = !sup; b.setAttribute('aria-pressed', sup ? 'true' : 'false'); st = null; msg = sup ? 'SupervisorJob on: a failing child won’t take its siblings down.' : 'Normal Job: one failure cancels the whole family.'; }
          if (k === 'start') { st = { parent: 'run', k: ['run', 'run', 'run'] }; msg = 'Three child coroutines run inside the screen’s scope.'; }
          if (k === 'cancel') { if (!st) st = { parent: 'run', k: ['run', 'run', 'run'] }; st = { parent: 'dead', k: ['dead', 'dead', 'dead'] }; msg = 'The scope was cancelled, so every child stopped. No leaks, no updates to a dead screen.'; }
          if (k === 'fail') {
            if (!st || st.parent !== 'run') st = { parent: 'run', k: ['run', 'run', 'run'] };
            if (sup) { st.k[1] = 'dead'; msg = '"load orders" failed, but with SupervisorJob the others keep running. Show an error for just that part.'; }
            else { st = { parent: 'dead', k: ['dead', 'dead', 'dead'] }; msg = '"load orders" failed and cancelled its parent, which cancelled the others too. That’s structured concurrency.'; }
          }
          paint();
        });
        paint();
      }
    },
    flow: stepper('Flow, StateFlow and SharedFlow: who hears what?', [
      ['Cold Flow: starts fresh for each collector', '<p>Like a video on demand: each viewer starts from the beginning. Two collectors = two network calls.</p>' + chips(['collector A: 1 2 3', 'collector B: 1 2 3'], ['on', 'on'])],
      ['StateFlow: always has a current value', '<p>Like a scoreboard: a late viewer sees the current score at once, not the history. Perfect for UI state.</p>' + chips(['emit 1', 'emit 2', 'late collector gets: 2'], ['', '', 'ok'])],
      ['StateFlow skips repeats', '<p>Setting the same value twice doesn’t notify anyone again.</p>' + chips(['2', '2 (skipped)', '3'], ['on', 'off', 'on'])],
      ['SharedFlow: events for whoever is listening', '<p>Like a live radio: if you weren’t tuned in, you missed it (unless you set replay). Good for one-off events like "show a snackbar".</p>' + chips(['emit "saved!"', 'listener A hears it', 'late listener: nothing'], ['', 'ok', 'off'])]
    ]),
    components: flips('the four app components (and fragments)', [
      ['🖼️', 'Activity', 'An entry point with a window. In modern apps, usually one Activity hosting Compose.'],
      ['🧩', 'Fragment', 'A reusable piece of UI with its own lifecycle, inside an Activity. Less needed with Compose.'],
      ['⚙️', 'Service', 'Work without a screen. Long work the user notices (music, navigation) must be a foreground service.'],
      ['📡', 'BroadcastReceiver', 'Reacts to system or app events, like "boot completed". Must finish quickly.'],
      ['🗂️', 'ContentProvider', 'Shares data with other apps through a standard interface, like contacts.']
    ]),
    lifecycle: (function () {
      var L = ['onCreate', 'onStart', 'onResume', '🔄 rotate: onPause', 'onStop', 'onDestroy', 'onCreate (new)', 'onResume'];
      var N = ['The Activity is created. Set up the UI. The ViewModel is created or reused.', 'It becomes visible.', 'It’s in front and the user can tap things.', 'The user rotates the phone. Android starts tearing the old Activity down.', 'No longer visible.', 'The old Activity is destroyed… but the ViewModel survives the rotation!', 'A brand-new Activity is created and gets the same ViewModel back, with its data.', 'Back in front, nothing lost. That’s why screen state lives in the ViewModel.'];
      return stepper('the Activity lifecycle (with a rotation)', L.map(function (n, k) { return [n, pills(L, k) + '<p>' + N[k] + '</p>']; }));
    })(),
    'compose-basics': {
      html: box('recomposition: who redraws?', '<div class="cols"><div class="col" data-a><b>Header("Shop")</b><span class="vhint">reads nothing that changes</span></div><div class="col" data-b><b>Text("Count: <span data-n>0</span>")</b><span class="vhint">reads count</span></div><div class="col" data-cc><b>CartBadge(<span data-m>0</span>)</b><span class="vhint">reads cartSize</span></div></div><div class="row"><button class="vb pri" type="button" data-k="count">count++</button><button class="vb" type="button" data-k="cart">add to cart</button></div><p class="cap" data-c>Tap a button and watch which boxes flash.</p>'),
      init: function (el) {
        var n = 0, m = 0;
        function flash(sel) { var x = el.querySelector(sel); x.classList.remove('flash'); void x.offsetWidth; x.classList.add('flash'); }
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-k]'); if (!b) return;
          if (b.getAttribute('data-k') === 'count') { n++; el.querySelector('[data-n]').textContent = n; flash('[data-b]'); el.querySelector('[data-c]').textContent = 'Only the Text that reads count recomposed. Header and CartBadge were skipped.'; }
          else { m++; el.querySelector('[data-m]').textContent = m; flash('[data-cc]'); el.querySelector('[data-c]').textContent = 'Only CartBadge recomposed. Compose redraws just what reads the changed state.'; }
        });
      }
    },
    'compose-advanced': sorter('which side-effect API fits?', ['LaunchedEffect', 'DisposableEffect', 'derivedStateOf', 'rememberUpdatedState'], [
      ['0', 'Load the user when userId changes', 'LaunchedEffect(userId). It restarts the coroutine when the key changes.'],
      ['1', 'Register a sensor listener and unregister it when the screen leaves', 'DisposableEffect, with onDispose to clean up.'],
      ['2', 'Show a "scroll to top" button only when the first visible item is past 5', 'derivedStateOf. It recomposes only when the true/false answer changes, not on every scroll pixel.'],
      ['3', 'A long-running timer that should call the latest onTimeout lambda', 'rememberUpdatedState, so the effect doesn’t restart but still uses the newest lambda.']
    ]),
    architecture: layers([['UI (Compose)', 'screens'], ['ViewModel', 'StateFlow'], ['Repository', 'one source of truth'], ['Room', 'local DB'], ['Retrofit', 'API']]),
    hilt: sorter('which Hilt scope?', ['@Singleton', '@ViewModelScoped', '@ActivityScoped', 'No scope'], [
      ['0', 'The OkHttpClient and Room database', '@Singleton. Expensive, shared by the whole app.'],
      ['1', 'A helper that holds state for one ViewModel', '@ViewModelScoped. Lives as long as that ViewModel.'],
      ['2', 'Something that needs the current Activity, like a permission helper', '@ActivityScoped. Careful: it dies on rotation.'],
      ['3', 'A cheap, stateless formatter', 'No scope. A new instance each time is fine and avoids holding memory.']
    ]),
    data: sorter('where should this data live?', ['DataStore', 'Room', 'EncryptedSharedPreferences / Keystore', 'A file'], [
      ['0', 'Dark mode on or off', 'DataStore. Small key-value settings, read as a Flow.'],
      ['2', 'The refresh token', 'Encrypted storage backed by the Keystore. Never plain preferences.'],
      ['1', '20,000 orders you search and filter', 'Room. Queries, indexes, Flow support and migrations.'],
      ['3', 'A downloaded PDF receipt', 'A file in app storage, with its path in Room.']
    ]),
    background: sorter('which background tool?', ['WorkManager', 'Foreground service', 'viewModelScope', 'Exact alarm'], [
      ['0', 'Upload crash logs sometime today, even after a reboot', 'WorkManager. Guaranteed, deferrable work with constraints like "on Wi-Fi".'],
      ['1', 'Play music while the screen is off', 'A foreground service with a notification. The user knows it’s running.'],
      ['2', 'Load the orders for the screen the user is looking at', 'viewModelScope. Tied to the screen; cancels when the user leaves.'],
      ['3', 'Ring an alarm clock at exactly 6:30', 'An exact alarm (needs the special permission on newer Android). WorkManager can’t promise exact times.']
    ]),
    navigation: backstack(['🏠 Home', '🛍️ Products', '📦 Details', '🛒 Cart', '💳 Checkout']),
    performance: lazyList('Column + forEach', 'LazyColumn'),
    testing: sorter('which kind of test catches this?', ['Local unit test', 'Compose UI test', 'Instrumented / end-to-end'], [
      ['0', 'The ViewModel emits an error state when the repository throws', 'Local unit test with a fake repository and a test dispatcher. Runs on your laptop in seconds.'],
      ['1', 'Tapping "Add" shows the item in the list', 'Compose UI test with createComposeRule and a fake ViewModel.'],
      ['2', 'A Room migration keeps real users’ data', 'Instrumented test on a device or emulator, with MigrationTestHelper.'],
      ['0', 'Price formatting for 1,234.5 taka', 'Local unit test. Pure logic.'],
      ['2', 'Log in, buy, and see the receipt', 'End-to-end on a device. Slow, so only a few of these.']
    ]),
    drills: drillTimer(['What survives a rotation, and why?', 'Explain launch vs async in coroutines.', 'StateFlow or SharedFlow for a one-off event? Why?', 'How does recomposition decide what to redraw?', 'Walk me through how Hilt creates a ViewModel.', 'How would you make a feed of 10,000 items smooth?', 'WorkManager or a foreground service for a big upload?', 'How do you keep an app working offline?', 'Design an offline-first POS app for Android.', 'How do you find and fix a memory leak?'])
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

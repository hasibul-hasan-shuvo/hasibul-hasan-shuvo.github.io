/* Anonymous reading stats for /learn, sent to Umami (no cookies, no personal data).
   Stays switched off until UMAMI_ID below holds the site's Website ID.
   Events, each with the guide's name:
     reached   {section, step}  a section came into view (how far people read)
     finished  {}               the end of the guide came into view
     marked    {}               "Mark this guide as finished" turned on (not when undone)
     quiz      {score}          every quiz question answered
     like      {}               the "This helped" button pressed
     language  {to}             the English / Bangla switch used
     topic     {topic}          interview guides: a topic opened
     learned   {topic}          interview guides: a topic marked as learned (not when undone) */
(function () {
  var UMAMI_ID = '84076794-ade9-499c-9aad-437fde3744b2';                                   // Website ID from Umami
  var UMAMI_SRC = 'https://cloud.umami.is/script.js';  // from the Umami tracking code
  var HOST = 'hasibulshuvo.com';

  // a guide's localized page (/learn/<slug>/bn/) counts as the same guide, so it shares one slug and one saved like
  var guide = location.pathname.replace(/^\/learn(\/|$)/, '').replace(/(^|\/)index\.html$/, '').replace(/\/+$/, '').replace(/(^|\/)(bn|en)$/, '') || 'hub';
  var live = UMAMI_ID && (location.hostname === HOST || location.hostname === 'www.' + HOST);
  var queue = [];
  var sent = {};

  function track(name, data, key) {
    if (key) { if (sent[key]) return; sent[key] = 1; }
    var d = { guide: guide };
    for (var k in data || {}) d[k] = data[k];
    if (!live) return;
    if (window.umami && window.umami.track) window.umami.track(name, d); else queue.push([name, d]);
  }
  window.LEARN_TRACK = track;

  if (live) {
    var s = document.createElement('script');
    s.defer = true; s.src = UMAMI_SRC;
    s.setAttribute('data-website-id', UMAMI_ID);
    s.setAttribute('data-domains', HOST + ',www.' + HOST);
    s.setAttribute('data-do-not-track', 'true');
    s.setAttribute('data-exclude-search', 'true');
    s.onload = function () { var q = queue; queue = []; q.forEach(function (e) { window.umami && window.umami.track(e[0], e[1]); }); };
    document.head.appendChild(s);
  }

  function seen(el, cb, ratio) {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); } });
    }, { threshold: ratio || 0, rootMargin: '0px 0px -40% 0px' });
    io.observe(el);
  }

  function start() {
    // how far: each section of a guide, once per visit to the page
    var secs = [].slice.call(document.querySelectorAll('main section[id]'));
    secs.forEach(function (sec, i) {
      seen(sec, function () { track('reached', { section: sec.id, step: (i + 1) + '/' + secs.length }, 'r:' + sec.id); });
    });
    var end = document.querySelector('.done-box');
    if (end) seen(end, function () { track('finished', {}, 'finished'); });

    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('button, a') : null;
      if (!t) return;
      // progress buttons toggle both ways: count only a change to finished, read after the page's own handler
      if (t.hasAttribute('data-mark-done')) setTimeout(function () { if (t.getAttribute('aria-pressed') === 'true') track('marked', {}, 'marked'); }, 0);
      else if (t.hasAttribute('data-lang-btn')) setTimeout(function () { track('language', { to: document.documentElement.getAttribute('data-lang') || document.documentElement.lang }); }, 0);
      else if (t.classList.contains('done') && t.closest('article[data-id]')) {
        var topic = t.closest('article').getAttribute('data-id');
        setTimeout(function () { if (t.classList.contains('is')) track('learned', { topic: topic }, 'l:' + topic); }, 0);
      }
    });

    // quiz: the score message appears once every question is answered
    var score = document.querySelector('[data-quiz-score]');
    if (score && 'MutationObserver' in window) {
      new MutationObserver(function () {
        if (score.parentNode.querySelector('.score-big')) {
          var m = (score.textContent.match(/[0-9০-৯]+/g) || []).map(function (n) { return n.replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); }); });
          var right = /টার মধ্যে/.test(score.textContent) ? m[1] : m[0], of = /টার মধ্যে/.test(score.textContent) ? m[0] : m[1];
          track('quiz', { score: right + '/' + of }, 'quiz');
        }
      }).observe(score.parentNode, { childList: true, subtree: true, characterData: true });
    }

    // interview guides: a topic is shown when its article loses "hidden"
    var arts = [].slice.call(document.querySelectorAll('article[data-id]'));
    if (arts.length && 'MutationObserver' in window) {
      var opened = function (a) { if (!a.hidden) track('topic', { topic: a.getAttribute('data-id') }, 't:' + a.getAttribute('data-id')); };
      arts.forEach(function (a) {
        opened(a);
        new MutationObserver(function () { opened(a); }).observe(a, { attributes: true, attributeFilter: ['hidden'] });
      });
    }

    // "This helped" button, one per browser per page
    [].slice.call(document.querySelectorAll('[data-like]')).forEach(function (b) {
      var key = 'learn-liked:' + guide;
      var on = function () { b.classList.add('liked'); b.setAttribute('aria-pressed', 'true'); b.disabled = true; };
      try { if (localStorage.getItem(key)) on(); } catch (e) {}
      b.addEventListener('click', function () {
        if (b.disabled) return;
        try { localStorage.setItem(key, '1'); } catch (e) {}
        on(); track('like', {}, 'like');
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

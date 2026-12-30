#!/usr/bin/env node
// Builds the static portfolio from data/portfolio.json into _site/.
// No dependencies: run with `node scripts/build.mjs`.
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '_site');
const DATA_DIR = join(ROOT, 'data');

const data = JSON.parse(readFileSync(join(DATA_DIR, 'portfolio.json'), 'utf8'));

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const color = (c, fallback = '#3DDC97') => (HEX.test(String(c || '').trim()) ? String(c).trim() : fallback);
const rgb = (hex) => {
  let h = color(hex).slice(1);
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
const mix = (hex, base, t) => {
  const a = rgb(hex), b = rgb(base);
  return '#' + a.map((v, i) => Math.round(b[i] + (v - b[i]) * t).toString(16).padStart(2, '0')).join('');
};
// lighten a card color until small text in it reads at 4.5:1 on the card background
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const readable = (hex) => {
  let c = color(hex);
  for (let t = 0.95; (lum(c) + 0.05) / (lum('#0D1115') + 0.05) < 4.5 && t > 0; t -= 0.05) c = mix(hex, '#FFFFFF', t);
  return c;
};
const lines = (s) => String(s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
// one line = a paragraph, several lines = a bullet list
const textBlock = (s) => {
  const l = lines(fill(s));
  return l.length > 1 ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : l.length ? `<p>${esc(l[0])}</p>` : '';
};
const url = (u) => {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^(https?:|mailto:|tel:)/i.test(s) || s.startsWith('#') || s.startsWith('/')) return s;
  if (/^[\w\-./]+$/.test(s)) return s; // relative path
  return '';
};
const on = (list) => (Array.isArray(list) ? list.filter((x) => x && x.enabled !== false) : []);
const P = data.profile || {};
const L = data.links || {};
const S = (data.settings && data.settings.sections) || {};
const years = Number(P.experienceYears) || 0;
const fill = (s) => String(s ?? '').replace(/\{years\}/g, String(years));
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const words = (n) => NUM_WORDS[n] || String(n);
const ACCENT = color(data.settings && data.settings.accent);
const ext = (href) => (/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : '');
const SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6"/></svg>';
const SVG_DL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14"/></svg>';
const SVG_MAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 6h16v12H4zM4 7l8 6 8-6"/></svg>';

// ---------- sections ----------
const projects = on(data.projects);
const jobs = on(data.experience);
const talks = on(data.talks);
const ventures = on(data.ventures);
const investor = data.investor && data.investor.enabled !== false ? data.investor : null;
const slugs = new Set();
for (const p of projects) {
  // a project gets its own page as soon as its "how it works" steps are filled in
  if (!lines(p.csSteps).length) continue;
  const base = String(p.name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project';
  let slug = base;
  for (let i = 2; slugs.has(slug); i++) slug = `${base}-${i}`;
  slugs.add(slug);
  p.slug = slug;
}
const education = on(data.education);
const certifications = on(data.certifications);
const stack = ((data.skills && data.skills.stack) || []).filter((r) => r && r.key);
const marquee = ((data.skills && data.skills.marquee) || []).filter(Boolean);
const stats = on(data.stats);

const show = {
  whatIDo: S.whatIDo !== false,
  work: S.work !== false && projects.length > 0,
  experience: S.experience !== false && jobs.length > 0,
  stack: S.stack !== false && (stack.length > 0 || education.length > 0 || certifications.length > 0),
  talks: S.talks !== false && talks.length > 0,
  beyond: S.beyond !== false && (ventures.length > 0 || !!investor),
};

// numbered nav, renumbered automatically when a section is hidden
const navDefs = [
  ['whatIDo', 'do', 'what_i_do'],
  ['work', 'work', 'work'],
  ['experience', 'experience', 'experience'],
  ['talks', 'talks', 'talks'],
  ['beyond', 'beyond', 'beyond_code'],
  ['contact', 'contact', 'contact'],
];
const nums = {};
let n = 0;
for (const [key] of navDefs) if (key === 'contact' || show[key]) nums[key] = String(++n).padStart(2, '0');
const navHtml = navDefs
  .filter(([key]) => nums[key])
  .map(([key, id, label]) => `<a href="#${id}"><span class="num">${nums[key]}.</span> ${label}</a>`)
  .join('\n');

const resume = url(L.resume);
const email = String(L.email || '').trim();
const socials = [
  L.github && `<a href="${esc(url(L.github))}"${ext(L.github)}>github ↗</a>`,
  L.linkedin && `<a href="${esc(url(L.linkedin))}"${ext(L.linkedin)}>linkedin ↗</a>`,
  L.upwork && `<a href="${esc(url(L.upwork))}"${ext(L.upwork)}>upwork ↗</a>`,
  email && `<a href="mailto:${esc(email)}">email ↗</a>`,
].filter(Boolean).join('');

const rot = (P.rotatingWords || []).filter(Boolean);
const role = P.role || 'Software Engineer';

// ---------- html parts ----------
const hero = `
<section id="top" class="hero">
  <div class="orb orb-1" aria-hidden="true"></div>
  <div class="orb orb-2" aria-hidden="true"></div>
  <div class="hero-copy">
    <div class="pill"><span class="dot pulse"></span>${esc(role)}${P.company ? ' @ ' + esc(P.company) : ''}${years ? ' · ' + years + '+ years' : ''}${P.openToWork ? ' · ' + esc(P.openToWork) : ''}</div>
    <h1>${P.fullName ? `<span class="h1-name">${esc(P.fullName)}</span> ` : ''}${esc(P.headline)} <span class="acc">${esc(P.headlineHighlight)}</span></h1>
    ${rot.length ? `<div class="ship"><span class="k">&gt; currently_shipping:</span> <span class="wd acc" data-words="${esc(JSON.stringify(rot))}">${esc(rot[0])}</span><span class="blink acc" aria-hidden="true">▌</span></div>` : ''}
    <p class="lead">${esc(fill(P.intro))}</p>
    <div class="ctas">
      ${show.work ? `<a class="btn btn-primary" href="#work">Explore my work ${SVG_ARROW}</a>` : ''}
      <a class="btn btn-ghost" href="#contact">Get in touch</a>
    </div>
    <div class="socials">${socials}</div>
  </div>
  <div class="code-wrap" aria-hidden="true">
    <div class="badge badge-1 fl"><span class="dot"></span>release v${years}.0 · years in prod</div>
    <div class="badge badge-2 fl">⚡ hot reload</div>
    <div class="code">
      <div class="code-bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i><span class="file">lib/engineer.dart</span></div>
      <div class="code-body">
<div class="ln" style="animation-delay:.1s"><span class="c-kw">class</span> <span class="c-ty">${esc((P.name || 'Engineer').replace(/[^A-Za-z0-9_]/g, '') || 'Engineer')}</span> <span class="c-kw">extends</span> <span class="c-ty">Engineer</span> {</div>
<div class="ln" style="animation-delay:.3s">  <span class="c-kw">final</span> role = <span class="c-st">'${esc(role)}'</span>;</div>
<div class="ln" style="animation-delay:.5s">  <span class="c-kw">final</span> experience = <span class="c-ty">Duration</span>(years: <span class="c-nu">${years}</span>);</div>
<div class="ln" style="animation-delay:.7s">  <span class="c-kw">final</span> domains = [</div>
<div class="ln" style="animation-delay:.9s">    <span class="c-st">'Mobile apps'</span>, <span class="c-st">'Payments'</span>, <span class="c-st">'Hardware'</span>,</div>
<div class="ln" style="animation-delay:1.1s">    <span class="c-st">'Computer Vision'</span>, <span class="c-st">'Leadership'</span>,</div>
<div class="ln" style="animation-delay:1.3s">  ];</div>
<div class="ln" style="animation-delay:1.5s"> </div>
<div class="ln" style="animation-delay:1.7s">  <span class="c-an">@override</span></div>
<div class="ln" style="animation-delay:1.9s">  <span class="c-ty">Future</span>&lt;<span class="c-ty">void</span>&gt; <span class="c-an">ship</span>() <span class="c-kw">async</span> =&gt;</div>
<div class="ln" style="animation-delay:2.1s">      build(offlineFirst: <span class="c-nu">true</span>);</div>
<div class="ln" style="animation-delay:2.3s">}<span class="blink acc">▌</span></div>
      </div>
    </div>
  </div>
</section>`;

const marqueeHtml = marquee.length
  ? `<div class="marquee" aria-hidden="true"><div class="marquee-track">${[...marquee, ...marquee]
      .map((t) => `<span>${esc(t)}</span><span class="sep">◆</span>`)
      .join('')}</div></div>`
  : '';

const statsHtml = stats.length
  ? `<section class="stats" aria-label="Highlights">${stats
      .map((s) => {
        const v = Number(s.value) || 0;
        const final = `${s.prefix || ''}${v.toLocaleString('en-US')}${s.suffix || ''}`;
        return `<div class="stat" data-reveal><div class="stat-val" data-count="${v}" data-prefix="${esc(s.prefix || '')}" data-suffix="${esc(s.suffix || '')}">${esc(final)}</div><div class="stat-label">${esc(fill(s.label))}</div></div>`;
      })
      .join('')}</section>`
  : '';

const whatIDo = !show.whatIDo ? '' : `
<section id="do" class="section">
  <div class="eyebrow">${nums.whatIDo}. what_i_do</div>
  <h2>Four disciplines, one engineer</h2>
  <div class="grid-2">
    <article class="card card-col" data-reveal>
      <div class="cap-vis" style="background:radial-gradient(circle at 50% 120%, rgba(var(--accent-rgb),.18), transparent 60%)" aria-hidden="true">
        <div class="ghost-phone fl" style="left:22%;top:70px;animation-delay:-1.5s"></div>
        <div class="phone fl"><div class="sk" style="height:34px"></div><div class="sk" style="height:10px;width:70%"></div><div class="sk" style="height:10px"></div><div class="sk" style="height:10px;width:55%"></div><div class="cta"></div></div>
        <div class="ghost-phone fl" style="right:22%;top:60px;animation-delay:-3s"></div>
      </div>
      <div class="cap-body"><div class="tag-c">// mobile</div><h3>Cross-platform Flutter apps</h3><p>Production Flutter apps from first commit to store release, built for performance, offline resilience and clean, testable architecture.</p></div>
    </article>
    <article class="card card-col" data-reveal>
      <div class="cap-vis" style="background:radial-gradient(circle at 50% 120%, rgba(255,184,107,.14), transparent 60%)" aria-hidden="true">
        <svg width="380" height="200" viewBox="0 0 380 200" fill="none" style="max-width:100%">
          <path d="M190 100 L60 40 M190 100 L60 160 M190 100 L320 40 M190 100 L320 160" stroke="#FFB86B" stroke-width="1.5" stroke-dasharray="6 6" style="animation:dash 1.4s linear infinite"/>
          <rect x="160" y="62" width="60" height="76" rx="12" fill="#11151A" stroke="#FFB86B" stroke-width="2"/><text x="190" y="105" text-anchor="middle" fill="#FFB86B" font-family="JetBrains Mono, monospace" font-size="11">APP</text>
          <rect x="20" y="20" width="80" height="40" rx="8" fill="#11151A" stroke="#2A313B"/><text x="60" y="44" text-anchor="middle" fill="#C9D1D9" font-family="JetBrains Mono, monospace" font-size="10">terminal</text>
          <rect x="20" y="140" width="80" height="40" rx="8" fill="#11151A" stroke="#2A313B"/><text x="60" y="164" text-anchor="middle" fill="#C9D1D9" font-family="JetBrains Mono, monospace" font-size="10">printer</text>
          <rect x="280" y="20" width="80" height="40" rx="8" fill="#11151A" stroke="#2A313B"/><text x="320" y="44" text-anchor="middle" fill="#C9D1D9" font-family="JetBrains Mono, monospace" font-size="10">scale</text>
          <rect x="280" y="140" width="80" height="40" rx="8" fill="#11151A" stroke="#2A313B"/><text x="320" y="164" text-anchor="middle" fill="#C9D1D9" font-family="JetBrains Mono, monospace" font-size="10">camera</text>
        </svg>
      </div>
      <div class="cap-body"><div class="tag-c">// hardware + payments</div><h3>Software that talks to devices</h3><p>Card terminals, thermal and network printers, Bluetooth scales: the reliable glue between a mobile app and the physical world.</p></div>
    </article>
    <article class="card card-col" data-reveal>
      <div class="cap-vis" style="background:radial-gradient(circle at 50% 120%, rgba(94,140,255,.18), transparent 60%)" aria-hidden="true">
        <div class="cam">
          <div class="obj" style="left:24px;top:40px;width:70px;height:90px;border-radius:10px"></div>
          <div class="obj" style="left:120px;top:60px;width:80px;height:70px;border-radius:40px"></div>
          <div class="obj" style="left:225px;top:30px;width:70px;height:110px;border-radius:10px"></div>
          <div class="bb" style="left:18px;top:34px;width:82px;height:102px;border-color:#5E8CFF"><span style="background:#5E8CFF">item_a</span></div>
          <div class="bb" style="left:114px;top:54px;width:92px;height:82px;border-color:#3DDC97;animation-delay:.8s"><span style="background:#3DDC97">item_b</span></div>
          <div class="bb" style="left:219px;top:24px;width:82px;height:122px;border-color:#FFB86B;animation-delay:1.6s"><span style="background:#FFB86B">item_c</span></div>
          <div class="scanline"></div>
        </div>
      </div>
      <div class="cap-body"><div class="tag-c">// ai + computer vision</div><h3>Cameras that understand products</h3><p>Detection plus embedding-based identification and multi-frame fusion, so products are recognised without a barcode scanner.</p></div>
    </article>
    <article class="card card-col" data-reveal>
      <div class="cap-vis" style="background:radial-gradient(circle at 50% 120%, rgba(199,146,234,.16), transparent 60%)" aria-hidden="true">
        <div class="ring"></div>
        <div class="layers"><div>presentation</div><div style="margin-left:14px">domain</div><div style="margin-left:28px">data · sync queue</div></div>
      </div>
      <div class="cap-body"><div class="tag-c">// architecture + leadership</div><h3>Systems and teams that scale</h3><p>Architecting mobile systems, setting code standards, reviewing code and mentoring developers. Led a product team as Technical Lead.</p></div>
    </article>
  </div>
</section>`;

const projectCard = (p) => {
  const c = color(p.color), ct = readable(p.color);
  const glyph = (p.glyph || (p.name || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 3)).toUpperCase();
  const tags = (Array.isArray(p.tags) ? p.tags : String(p.tags || '').split(',')).map((t) => String(t).trim()).filter(Boolean);
  const link = url(p.url);
  return `<article class="card card-col${p.featured ? ' featured' : ''}" data-reveal>
    <div class="proj-top" style="background:linear-gradient(135deg, ${mix(c, '#0D1115', 0.16)}, #0D1115)">
      <div class="proj-glyph" style="color:${c}" aria-hidden="true">${esc(glyph)}</div>
      ${p.status ? `<span class="proj-status" style="border-color:${c};color:${ct}">${esc(p.status)}</span>` : ''}
    </div>
    <div class="proj-body">
      ${p.subtitle ? `<div class="where">${esc(p.subtitle)}</div>` : ''}
      <h3>${esc(p.name)}</h3>
      <p>${esc(fill(p.description))}</p>
      ${tags.length ? `<div class="proj-tags">${esc(tags.join(' · '))}</div>` : ''}
      ${p.slug || link ? `<div class="proj-links">${p.slug ? `<a class="proj-link" href="projects/${p.slug}/" style="color:${ct}">how it works →</a>` : ''}${link ? `<a class="proj-link" href="${esc(link)}"${ext(link)} style="color:${ct}">view project ↗</a>` : ''}</div>` : ''}
    </div>
  </article>`;
};

const work = !show.work ? '' : `
<section id="work" class="section">
  <div class="eyebrow">${nums.work}. selected_work</div>
  <h2>Things I've built &amp; shipped</h2>
  <div class="grid-3">${projects.map(projectCard).join('\n')}</div>
</section>`;

const jobCard = (j, i) => {
  const cur = !!j.current;
  const when = `${j.start || ''}${j.start ? ' — ' : ''}${cur ? 'Present' : j.end || ''}`;
  const node = cur ? 'on' : i === 0 || (i === 1 && jobs[0] && jobs[0].current) ? 'mid' : '';
  return `<div class="card job" data-reveal>
    <span class="node ${node}" aria-hidden="true"></span>
    <div class="when">${esc(when)}</div>
    <h3 class="h">${esc(j.title)}${j.company ? ` <span class="acc">@ ${esc(j.company)}</span>` : ''}</h3>
    ${textBlock(j.description)}
  </div>`;
};

const experience = !show.experience ? '' : `
<section id="experience" class="section">
  <div class="eyebrow">${nums.experience}. experience</div>
  <h2>${years ? `${years}+ years, ` : ''}${words(jobs.length)} chapter${jobs.length === 1 ? '' : 's'}</h2>
  <div class="timeline">${jobs.map(jobCard).join('\n')}</div>
</section>`;

const stackEdu = !show.stack ? '' : `
<section class="section grid-2" style="padding-top:96px">
  ${stack.length ? `<div class="card term" data-reveal>
    <div class="prompt">$ cat stack.yaml</div>
    <div class="yaml">${stack.map((r, i) => `<div><span class="k">${esc(r.key)}:</span> <span class="v">${esc(r.value)}</span>${i === stack.length - 1 ? '<span class="blink acc" aria-hidden="true">▌</span>' : ''}</div>`).join('')}</div>
  </div>` : ''}
  ${education.length || certifications.length ? `<div class="side-col">` : ''}
  ${education.length ? `<div class="card term" data-reveal>
    <div class="prompt">$ cat education.md</div>
    ${education.map((e) => `<div class="edu"><h3 class="h">${esc(e.degree)}</h3><p>${esc(e.institution)}${e.start || e.end ? `<br>${esc(e.start)}${e.start && e.end ? ' — ' : ''}${esc(e.end)}` : ''}</p></div>`).join('')}
  </div>` : ''}
  ${certifications.length ? `<div class="card term" data-reveal>
    <div class="prompt">$ cat certifications.md</div>
    ${certifications.map((c) => `<div class="edu"><h3 class="h">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)} ↗</a>` : esc(c.name)}</h3><p>${esc(c.issuer || '')}${c.year ? `${c.issuer ? ' · ' : ''}${esc(c.year)}` : ''}</p></div>`).join('')}
  </div>` : ''}
  ${education.length || certifications.length ? `</div>` : ''}
</section>`;

const talksHtml = !show.talks ? '' : `
<section id="talks" class="section">
  <div class="eyebrow">${nums.talks}. talks</div>
  <h2>On stage</h2>
  <div class="${talks.length % 3 === 0 ? 'grid-3' : 'grid-2'}">${talks
    .map((t) => {
      const link = url(t.url);
      const tag = link ? 'a' : 'div';
      return `<${tag} class="card talk" data-reveal${link ? ` href="${esc(link)}"${ext(link)}` : ''}>
      <div class="ev">${esc(t.event)}${t.year ? ' · ' + esc(t.year) : ''}</div>
      <div class="tt">“${esc(t.title)}”</div>
      ${t.audience ? `<div class="aud">${esc(t.audience)}</div>` : ''}
      ${link ? '<div class="go">slides ↗</div>' : ''}
    </${tag}>`;
    })
    .join('\n')}</div>
</section>`;

// width/height of a local PNG, so the page doesn't jump when it loads
const pngSize = (rel) => {
  const f = join(DATA_DIR, rel);
  if (!/\.png$/i.test(rel) || !existsSync(f)) return '';
  const b = readFileSync(f);
  return ` width="${b.readUInt32BE(16)}" height="${b.readUInt32BE(20)}"`;
};
const ventureCard = (v) => {
  const c = color(v.color, '#C9A55C');
  const link = url(v.url);
  const logo = url(v.logo);
  return `<article class="card venture" data-reveal style="background:#0B0B0B;border-color:${mix(c, '#0B0B0B', 0.2)}">
    <div class="glow" aria-hidden="true" style="background:radial-gradient(circle, ${rgba(c, 0.22)}, transparent 65%)"></div>
    ${logo ? `<img class="fl" src="${esc(logo.startsWith('assets/') ? 'data/' + logo : logo)}" alt="${esc(v.name)} logo"${pngSize(logo)} loading="lazy" decoding="async" style="filter:drop-shadow(0 0 24px ${rgba(c, 0.35)})">` : `<h3 class="h" style="color:${c}">${esc(v.name)}</h3>`}
    ${v.label ? `<div class="lbl" style="color:${c}">${esc(v.label)}</div>` : ''}
    ${v.description ? `<p style="color:#BDB6AA">${esc(fill(v.description))}</p>` : ''}
    ${link ? `<a href="${esc(link)}"${ext(link)} style="color:${c}">${esc(v.linkText || 'visit')} ↗</a>` : ''}
  </article>`;
};

const investorCard = !investor ? '' : `<article class="card inv" data-reveal>
    <svg width="100%" height="110" viewBox="0 0 400 110" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M0 95 L50 82 L95 88 L140 64 L185 70 L230 46 L275 52 L320 26 L360 32 L400 10" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 6" style="animation:dash 1.6s linear infinite"/>
      <path d="M0 95 L50 82 L95 88 L140 64 L185 70 L230 46 L275 52 L320 26 L360 32 L400 10 L400 110 L0 110 Z" fill="rgba(var(--accent-rgb),.08)"/>
      <circle cx="396" cy="12" r="5" fill="var(--accent)"/>
    </svg>
    <div class="txt">
      ${investor.label ? `<div class="lbl">${esc(investor.label)}</div>` : ''}
      <h3 class="h">${esc(investor.title)}</h3>
      ${investor.description ? `<p>${esc(fill(investor.description))}</p>` : ''}
    </div>
  </article>`;

const beyond = !show.beyond ? '' : `
<section id="beyond" class="section">
  <div class="eyebrow">${nums.beyond}. beyond_code</div>
  <h2>${ventures.length && investor ? 'Founder &amp; investor' : ventures.length ? 'Founder' : 'Investor'}</h2>
  <div class="grid-2">${ventures.map(ventureCard).join('\n')}${investorCard}</div>
</section>`;

const learnHtml = `
<section id="learn" class="section">
  <div class="eyebrow">// free_guides</div>
  <h2>Learn what I've learned, free</h2>
  <a class="card learn-card" href="learn/" data-reveal>
    <div class="learn-copy">
      <p>Interactive guides for mobile engineers: Flutter and Android interview prep, object-oriented programming, offline-first sync, POS hardware, mobile and backend system design, going full stack and shipping with AI agents. Live demos, model answers and quizzes, shared as sadaqah.</p>
      <span class="btn btn-primary">Start learning ${SVG_ARROW}</span>
    </div>
    <div class="learn-list" aria-hidden="true">
      <span>offline-first-sync</span><span>pos-hardware</span><span>mobile-system-design</span><span>backend-system-design</span><span>mobile-to-full-stack</span><span>ai-agents-for-mobile</span><span>object-oriented</span><span>flutter + kotlin prep</span>
    </div>
  </a>
</section>`;

const contact = `
<section id="contact" class="contact">
  <div class="orb-c" aria-hidden="true"></div>
  <div class="eyebrow" style="margin:0">${nums.contact}. what's next?</div>
  <h2>Let's build something<br>that ships.</h2>
  ${P.availability ? `<p>${esc(fill(P.availability))}</p>` : ''}
  ${P.location ? `<div class="loc">${esc(P.location)}</div>` : ''}
  ${email ? `<a class="btn btn-primary" href="mailto:${esc(email)}">${esc(P.contactButton || 'Get in touch')} ${SVG_MAIL}</a>` : ''}
  <div class="socials" style="justify-content:center">${socials}</div>
</section>`;

const meta = data.meta || {};
const title = meta.siteTitle || `${P.fullName || P.name} — ${role}`;
const desc = fill(meta.description || P.intro || '');
const siteUrl = String(meta.siteUrl || '').replace(/\/$/, '');
const yearNow = new Date().getFullYear();

// ---------- search engines ----------
// accepts the bare code or the whole <meta> tag Google/Bing gives you
const verifyCode = (v) => { const m = /content=["']([^"']+)/.exec(String(v || '')); return (m ? m[1] : String(v || '')).trim(); };
const verifyTags = [['google-site-verification', meta.googleVerification], ['msvalidate.01', meta.bingVerification]]
  .map(([name, v]) => (verifyCode(v) ? `<meta name="${name}" content="${esc(verifyCode(v))}">\n` : '')).join('');
const ldTag = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const PERSON_ID = `${siteUrl}/#person`;
const place = String(P.location || '').split('·')[0].split(',').map((x) => x.trim()).filter(Boolean);
const personLd = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: P.fullName || P.name,
  alternateName: (P.alternateNames || []).filter(Boolean),
  jobTitle: role,
  description: desc,
  url: `${siteUrl}/`,
  email: email ? `mailto:${email}` : undefined,
  worksFor: P.companyFull ? { '@type': 'Organization', name: P.companyFull } : undefined,
  address: place.length === 2 ? { '@type': 'PostalAddress', addressLocality: place[0], addressCountry: place[1] } : undefined,
  alumniOf: education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.institution })),
  hasCredential: certifications.map((c) => ({ '@type': 'EducationalOccupationalCredential', name: c.name, recognizedBy: c.issuer ? { '@type': 'Organization', name: c.issuer } : undefined })),
  knowsAbout: [...new Set(marquee)],
  sameAs: [L.github, L.linkedin, L.upwork].filter(Boolean),
};
const homeLd = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: P.fullName || P.name, inLanguage: 'en', publisher: { '@id': PERSON_ID } },
    { '@type': 'ProfilePage', '@id': `${siteUrl}/#profile`, url: `${siteUrl}/`, name: title, isPartOf: { '@id': `${siteUrl}/#website` }, mainEntity: { '@id': PERSON_ID } },
    personLd,
  ],
};
const authorLd = { '@type': 'Person', '@id': PERSON_ID, name: P.fullName || P.name, url: `${siteUrl}/` };
const pageLd = (path, name, description, crumb) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Article', headline: name, description, url: `${siteUrl}/${path}`, mainEntityOfPage: `${siteUrl}/${path}`, inLanguage: 'en', image: `${siteUrl}/assets/og.png`, author: authorLd },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: P.fullName || P.name, item: `${siteUrl}/` }, { '@type': 'ListItem', position: 2, name: crumb, item: `${siteUrl}/${path}` }] },
  ],
});

const hasOg = existsSync(join(ROOT, 'src', 'og.png'));
const ogTags = hasOg && siteUrl ? `<meta property="og:image" content="${esc(siteUrl)}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">';
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">`;
const VER = Date.now().toString(36);
const accentStyle = `<style>:root{--accent:${ACCENT};--accent-rgb:${rgb(ACCENT).join(', ')}}</style>`;

// small standalone pages (project pages, 404) that share the site's look
const subPage = ({ pageTitle, pageDesc, path, base, body, noindex, ld }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(pageDesc)}">
<meta name="theme-color" content="#07090C">
${noindex ? '<meta name="robots" content="noindex">' : `<meta property="og:type" content="article">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(pageDesc)}">
${siteUrl ? `<meta property="og:url" content="${esc(siteUrl)}/${path}">\n<link rel="canonical" href="${esc(siteUrl)}/${path}">` : ''}
${ogTags}
${ld ? ldTag(ld) : ''}`}
<link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml">
${FONTS}
<link rel="stylesheet" href="${base}assets/site.css?v=${VER}">
${accentStyle}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<nav class="nav sub" aria-label="Main">
  <a href="${base}" class="brand">~/${esc(String(P.name || 'me').toLowerCase())}<span class="blink acc" aria-hidden="true">_</span></a>
  <a class="back" href="${base}#work">← all work</a>
</nav>
<main id="main">
${body}
</main>
<footer class="footer"><span>© ${yearNow} ${esc(P.fullName || P.name)}</span><span><a href="${base}">back to portfolio</a></span></footer>
</div>
</body>
</html>
`;

// a LinkedIn post or YouTube link becomes a player; anything else is ignored
const videoEmbed = (u) => {
  const s = String(u || '');
  const li = /linkedin\.com\/.*?(activity|ugcPost|share)[:-](\d{10,})/.exec(s);
  if (li) return { src: `https://www.linkedin.com/embed/feed/update/urn:li:${li[1]}:${li[2]}?compact=1`, cls: 'tall', link: `https://www.linkedin.com/feed/update/urn:li:${li[1]}:${li[2]}/`, site: 'LinkedIn' };
  const yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/.exec(s);
  return yt ? { src: `https://www.youtube-nocookie.com/embed/${yt[1]}`, cls: '', link: `https://youtu.be/${yt[1]}`, site: 'YouTube' } : null;
};

const projectPage = (p) => {
  const video = videoEmbed(p.csVideo);
  const c = readable(p.color);
  const tools = (Array.isArray(p.csTools) ? p.csTools : []).filter(Boolean);
  const link = url(p.url);
  // each step line is "Title: explanation"
  const steps = lines(p.csSteps).map((l) => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i), l.slice(i + 1).trim()] : [l, '']; });
  const block = (label, text) => (lines(text).length ? `<section class="cs-block"><h2>${label}</h2>${textBlock(text)}</section>` : '');
  return subPage({
    pageTitle: `${p.seoTitle || p.name} · ${P.fullName || P.name}`,
    ld: siteUrl ? pageLd(`projects/${p.slug}/`, p.seoTitle || p.name, fill(p.description), p.name) : null,
    pageDesc: fill(p.description),
    path: `projects/${p.slug}/`,
    base: '../../',
    body: `<article class="cs">
  <header>
    ${p.subtitle ? `<div class="eyebrow" style="color:${c}">${esc(p.subtitle)}</div>` : ''}
    <h1>${esc(p.name)}</h1>
    <p class="lead">${esc(fill(p.description))}</p>
  </header>
  ${video ? `<section class="cs-block"><h2>See it</h2><iframe class="cs-video ${video.cls}" src="${esc(video.src)}" title="${esc(p.name)} video" loading="lazy" allowfullscreen></iframe><p class="cs-alt"><a href="${esc(video.link)}" target="_blank" rel="noopener">watch on ${video.site} ↗</a></p></section>` : ''}
  ${block('The problem', p.csProblem)}
  ${block('My role', p.csRole)}
  <section class="cs-block"><h2>How it works</h2>
    <ol class="cs-steps">${steps.map(([t, d]) => `<li class="card" style="--c:${c}"><h3>${esc(t)}</h3>${d ? `<p>${esc(fill(d))}</p>` : ''}</li>`).join('')}</ol>
  </section>
  ${tools.length ? `<section class="cs-block"><h2>Built with</h2><ul class="cs-tools">${tools.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  ${block('Outcome', p.csResult)}
  <div class="ctas">${email ? `<a class="btn btn-primary" href="mailto:${esc(email)}?subject=${encodeURIComponent(p.name)}">Ask me about it ${SVG_MAIL}</a>` : ''}${link ? `<a class="btn btn-ghost" href="${esc(link)}"${ext(link)}>View project ↗</a>` : ''}</div>
</article>`,
  });
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(P.fullName || P.name)}">
<meta name="robots" content="index, follow, max-image-preview:large">
${verifyTags}<meta name="theme-color" content="#07090C">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(P.fullName || P.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${siteUrl ? `<meta property="og:url" content="${esc(siteUrl)}/">\n<link rel="canonical" href="${esc(siteUrl)}/">` : ''}
${ogTags}
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
${FONTS}
<link rel="stylesheet" href="assets/site.css?v=${VER}">
${accentStyle}
${ldTag(homeLd)}
</head>
<body>
<a class="skip" href="#top">Skip to content</a>
<div class="wrap">
<nav class="nav" aria-label="Main">
  <a href="#top" class="brand">~/${esc(String(P.name || 'me').toLowerCase())}<span class="blink acc">_</span></a>
  <button class="menu-btn" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <div class="nav-links" id="nav-links">
${navHtml}
<a href="learn/" class="learn-link">free_guides<span class="new-dot" aria-hidden="true"></span></a>
${resume ? `<a class="btn-outline" href="${esc(resume)}"${ext(resume)}>resume.pdf ${SVG_DL}</a>` : ''}
  </div>
</nav>
</div>
<main>
<div class="wrap">
${hero}
</div>
${marqueeHtml}
<div class="wrap">
${statsHtml}
${whatIDo}
${work}
${experience}
${stackEdu}
${talksHtml}
${beyond}
${learnHtml}
${contact}
</div>
</main>
<div class="wrap">
<footer class="footer"><span>© ${yearNow} ${esc(P.fullName || P.name)} · Built by hand, hosted on GitHub Pages</span><span>git commit -m "thanks for scrolling"</span></footer>
</div>
<script src="assets/site.js" defer></script>
</body>
</html>
`;

// ---------- write ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
writeFileSync(join(OUT, 'index.html'), html);
const copyDir = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const src = join(from, name), dst = join(to, name);
    if (statSync(src).isDirectory()) copyDir(src, dst); else copyFileSync(src, dst);
  }
};
copyFileSync(join(ROOT, 'src', 'site.css'), join(OUT, 'assets', 'site.css'));
copyFileSync(join(ROOT, 'src', 'site.js'), join(OUT, 'assets', 'site.js'));
copyFileSync(join(ROOT, 'src', 'favicon.svg'), join(OUT, 'assets', 'favicon.svg'));
if (existsSync(join(DATA_DIR, 'assets'))) copyDir(join(DATA_DIR, 'assets'), join(OUT, 'data', 'assets'));
// free learning guides: static pages copied as they are, served at /learn/
if (existsSync(join(ROOT, 'learn'))) copyDir(join(ROOT, 'learn'), join(OUT, 'learn'));
// a guide with a bn.json beside it also gets a Bangla page at /learn/<guide>/bn/,
// built from the same file, so search engines can show it to Bangla readers
const bnGuidePage = (html, bn, slug) => {
  const en = `https://hasibul-hasan-shuvo.github.io/learn/${slug}/`, bnUrl = `${en}bn/`;
  const attr = (s) => esc(s);
  let out = html
    .replace('<html lang="en">', '<html lang="bn" data-lang="bn" data-default-lang="bn">')
    .replace(/<title>[^<]*<\/title>/, `<title>${attr(bn.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${attr(bn.description)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${attr(bn.ogTitle)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${attr(bn.ogDescription)}`)
    .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${attr(bn.ogTitle)}`)
    .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${attr(bn.ogDescription)}`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*/, `$1${attr(bn.ogImageAlt)}`)
    .replace('<meta property="og:locale" content="en_US">\n<meta property="og:locale:alternate" content="bn_BD">', '<meta property="og:locale" content="bn_BD">\n<meta property="og:locale:alternate" content="en_US">')
    .replace(`<link rel="canonical" href="${en}">`, `<link rel="canonical" href="${bnUrl}">`)
    .replace(`<meta property="og:url" content="${en}">`, `<meta property="og:url" content="${bnUrl}">`)
    // one folder deeper: every relative link climbs one more level
    .replace(/((?:href|src)=")((?:\.\.\/)+)/g, '$1../$2');
  out = out.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (m, json) => {
    const ld = JSON.parse(json), main = ld['@graph'][0], crumbs = ld['@graph'][1];
    Object.assign(main, { '@id': `${bnUrl}#guide`, url: bnUrl, mainEntityOfPage: bnUrl, inLanguage: 'bn', headline: main.alternativeHeadline || bn.ogTitle, alternativeHeadline: main.headline, description: bn.description });
    const last = crumbs.itemListElement[crumbs.itemListElement.length - 1];
    Object.assign(last, { name: bn.crumb, item: bnUrl });
    return ldTag(ld);
  });
  return out;
};
if (existsSync(join(ROOT, 'learn'))) for (const slug of readdirSync(join(ROOT, 'learn'))) {
  const cfg = join(ROOT, 'learn', slug, 'bn.json');
  if (!existsSync(cfg)) continue;
  mkdirSync(join(OUT, 'learn', slug, 'bn'), { recursive: true });
  writeFileSync(join(OUT, 'learn', slug, 'bn', 'index.html'), bnGuidePage(readFileSync(join(ROOT, 'learn', slug, 'index.html'), 'utf8'), JSON.parse(readFileSync(cfg, 'utf8')), slug));
}
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`Built _site/index.html — ${projects.length} projects, ${jobs.length} roles, ${talks.length} talks, ${ventures.length} ventures.`);
if (hasOg) copyFileSync(join(ROOT, 'src', 'og.png'), join(OUT, 'assets', 'og.png'));
for (const p of projects.filter((x) => x.slug)) {
  mkdirSync(join(OUT, 'projects', p.slug), { recursive: true });
  writeFileSync(join(OUT, 'projects', p.slug, 'index.html'), projectPage(p));
}
writeFileSync(join(OUT, '404.html'), subPage({
  pageTitle: `Page not found · ${P.fullName || P.name}`, pageDesc: 'This page does not exist.', base: '/', noindex: true,
  body: '<article class="cs"><header><div class="eyebrow">$ exit 404</div><h1>Nothing lives here.</h1><p class="lead">The link is old or mistyped.</p></header><div class="ctas"><a class="btn btn-primary" href="/">Back to the portfolio</a></div></article>',
}));
// robots.txt + sitemap.xml list every page that was built, whatever added it
if (siteUrl) {
  const pages = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const f = join(dir, name);
      if (statSync(f).isDirectory()) walk(f);
      else if (name === 'index.html') {
        const path = relative(OUT, dir).split(sep).filter(Boolean).map((x) => x + '/').join('');
        pages.push(path);
        // hand-written pages (such as /learn/) get whatever search tags they are missing
        // and any old github.io address in them becomes the current site address
        const raw = readFileSync(f, 'utf8');
        const page = raw.replaceAll('https://hasibul-hasan-shuvo.github.io', siteUrl);
        const pageTitle = (/<title>([^<]*)/.exec(page) || [])[1];
        const add = [
          /rel="canonical"/.test(page) ? '' : `<link rel="canonical" href="${esc(siteUrl)}/${path}">`,
          /property="og:url"/.test(page) ? '' : `<meta property="og:url" content="${esc(siteUrl)}/${path}">`,
          /property="og:image"/.test(page) ? '' : ogTags,
          /application\/ld\+json/.test(page) || !pageTitle ? '' : ldTag(pageLd(path, unesc(pageTitle), unesc((/name="description" content="([^"]*)"/.exec(page) || [])[1] || ''), unesc(pageTitle).split(' · ')[0])),
        ].filter(Boolean).join('\n');
        if (add || page !== raw) writeFileSync(f, page.replace('</head>', () => (add ? `${add}\n</head>` : '</head>')));
      }
    }
  };
  walk(OUT);
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.sort().map((x) => `  <url><loc>${esc(siteUrl)}/${x}</loc></url>`).join('\n')}\n</urlset>\n`);
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
}

# hasibul-hasan-shuvo.github.io

Personal portfolio — built from `data/portfolio.json` and deployed to GitHub Pages by GitHub Actions.

```
data/portfolio.json     ← content (synced automatically from the private portfolio-panel repo)
data/assets/            ← images referenced by the content
src/site.css, site.js   ← design + small animations (V1 "Terminal")
scripts/build.mjs       ← renders _site/index.html from the JSON (no dependencies)
.github/workflows/deploy.yml  ← build + deploy on every push to main
legacy/                 ← the previous site, kept for reference (not deployed)
```

**Don't edit `data/` here by hand** — edit in the panel; the `portfolio-panel` repo overwrites this folder on every save.

## Local preview

```bash
node scripts/build.mjs
python3 -m http.server 8080 --directory _site   # http://localhost:8080
```

## Pages setting

Settings → Pages → Build and deployment → **Source: GitHub Actions**.

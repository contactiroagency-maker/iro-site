// Génère, à chaque déploiement Netlify, une page par étude de cas (/realisations/<slug>/)
// et le plan du site (sitemap.xml) à partir de assets/projects.json (modifiable dans /admin).
// Aucun module externe : lancé par Netlify avec « node scripts/build.mjs ».
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://iro-agency.com';
const OUT_DIR = path.join(ROOT, 'realisations');

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/projects.json'), 'utf8'));
const projects = (data.projects || []).filter(p => p && p.title && /^[a-z0-9-]+$/.test(p.slug || ''));

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rel = u => !u ? '' : /^https?:\/\//.test(u) ? u : '/' + String(u).replace(/^\/+/, '');
const abs = u => !u ? '' : /^https?:\/\//.test(u) ? u : SITE + rel(u);
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[ ,;:.\-–—]+$/, '') + '…'; };

const FOOTER = `<footer>
  <a href="/"><img src="/assets/logo-iro-sm.webp" alt="IRO Agency" width="30" height="20" loading="lazy"></a>
  <p class="footer-id">IRO Agency · Agence de création de contenus à Annecy, Haute-Savoie · <a href="mailto:contact@iro-agency.com">contact@iro-agency.com</a> · <a href="tel:+33684609626">06 84 60 96 26</a></p>
  <div class="socials"><a href="https://www.instagram.com/iro_agency/" target="_blank" rel="noopener">Instagram</a></div>
  <div class="legal"><a href="/mentions-legales/">Mentions légales</a><a href="/confidentialite/">Confidentialité</a></div>
</footer>`;

function head({ title, description, url, image, jsonld }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#0a0a0a">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="IRO Agency">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/page.css">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header class="pg-head">
  <a class="pg-logo" href="/"><img src="/assets/logo-iro-sm.webp" alt="IRO Agency — accueil" width="51" height="34"></a>
  <a class="btn filled" href="/#contact">Discuter de votre projet +</a>
</header>`;
}

function projectPage(p) {
  const url = `${SITE}/realisations/${p.slug}/`;
  const title = `${p.title} — étude de cas réseaux sociaux | IRO Agency`;
  const description = clip(p.description || `Étude de cas IRO Agency : ${p.title}.`, 158);
  const image = abs(p.image || (p.gallery && p.gallery[0] && p.gallery[0].poster)) || `${SITE}/assets/og-iro.jpg`;
  const meta = [p.secteur, p.depuis].filter(Boolean).join(' · ');
  const socials = (p.socials || []).filter(s => s && s.url).map(s =>
    `<a class="cs-pill" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('');
  const kpis = (p.kpis || []).filter(k => k && k.value).map(k =>
    `<div class="cs-kpi"><span class="cs-kpi-v">${esc(k.value)}</span><span class="cs-kpi-l">${esc(k.label)}</span></div>`).join('');
  let gallery = (p.gallery || []).filter(g => g && g.src);
  if (!gallery.length && p.video) gallery = [{ src: p.video, poster: p.image, caption: '' }];
  const galleryHtml = gallery.map(g => `
      <figure class="cs-item">
        <div class="cs-frame"><video src="${esc(rel(g.src))}"${g.poster ? ` poster="${esc(rel(g.poster))}"` : ''} width="720" height="1280" controls playsinline webkit-playsinline preload="none" muted aria-label="${esc(g.caption || p.title)}"></video></div>
        ${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}
      </figure>`).join('');
  const sections = (p.sections || []).filter(s => s && s.text).map(s =>
    `<div class="cs-sec"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div>`).join('');
  const others = projects.filter(o => o.slug !== p.slug).map(o => `
      <li><a href="/realisations/${o.slug}/">${o.image ? `<img src="${esc(rel(o.image))}" alt="" width="58" height="58" loading="lazy">` : ''}<div><strong>${esc(o.title)}</strong>${o.highlight ? `<span>${esc(o.highlight)}</span>` : ''}</div></a></li>`).join('');

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': url + '#etude',
        name: `${p.title} — étude de cas`,
        headline: `${p.title} : contenus et réseaux sociaux`,
        description,
        url,
        image,
        inLanguage: 'fr-FR',
        genre: 'Étude de cas',
        about: { '@type': 'Organization', name: p.title, ...(p.socials && p.socials[0] ? { sameAs: p.socials.filter(s => s && s.url).map(s => s.url) } : {}) },
        creator: { '@id': SITE + '/#agence' },
        publisher: { '@type': 'ProfessionalService', '@id': SITE + '/#agence', name: 'IRO Agency', url: SITE + '/' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: 'Réalisations', item: SITE + '/#portfolio' },
          { '@type': 'ListItem', position: 3, name: p.title, item: url },
        ],
      },
    ],
  };

  return `${head({ title, description, url, image, jsonld })}
<main class="pg">
  <nav class="crumbs" aria-label="Fil d'Ariane"><a href="/">Accueil</a> / <a href="/#portfolio">Réalisations</a> / <span>${esc(p.title)}</span></nav>
  <article class="cs">
    <span class="kicker">Étude de cas</span>
    <h1>${esc(p.title)}<span class="plus">.</span></h1>
    ${meta ? `<p class="cs-meta">${esc(meta)}</p>` : ''}
    ${p.description ? `<p class="cs-lead">${esc(p.description)}</p>` : ''}
    ${socials ? `<div class="cs-socials">${socials}</div>` : ''}
    ${kpis ? `<div class="cs-kpis">${kpis}</div>${p.kpiSource ? `<p class="cs-source">${esc(p.kpiSource)}</p>` : ''}` : ''}
    ${galleryHtml ? `<div class="cs-gallery">${galleryHtml}
    </div>` : ''}
    ${sections ? `<div class="cs-secs">${sections}</div>` : ''}
  </article>
  ${others ? `<section class="pg-more"><h2>Autres réalisations</h2><ul>${others}
  </ul></section>` : ''}
  <section class="pg-cta">
    <h2>Un projet du même type<span class="plus">?</span></h2>
    <p>IRO Agency crée et gère les contenus réseaux sociaux des entreprises d'Annecy, de Haute-Savoie, de Savoie, d'Isère et de Genève : stratégie, tournage dans vos locaux, reels, TikTok et publication.</p>
    <a class="btn filled" href="/#contact">Discuter de votre projet +</a>
  </section>
</main>
${FOOTER}
<script>
  // Une seule vidéo joue à la fois
  const vids = document.querySelectorAll('.cs-gallery video');
  vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));
</script>
</body>
</html>
`;
}

// 1. Pages des études de cas
fs.rmSync(OUT_DIR, { recursive: true, force: true });
for (const p of projects) {
  const dir = path.join(OUT_DIR, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), projectPage(p));
}
// Sans page d'index dédiée, /realisations/ renvoie vers le portfolio de l'accueil
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><title>Réalisations — IRO Agency</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="${SITE}/"><meta http-equiv="refresh" content="0; url=/#portfolio"></head><body><a href="/#portfolio">Voir nos réalisations</a></body></html>\n`);

// 2. Plan du site
const urls = [`${SITE}/`, ...projects.map(p => `${SITE}/realisations/${p.slug}/`), `${SITE}/mentions-legales/`, `${SITE}/confidentialite/`];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

console.log(`IRO : ${projects.length} pages d'études de cas et sitemap.xml (${urls.length} adresses) générés.`);

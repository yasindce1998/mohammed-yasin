// Generates the crawlable static layer from public/js/config.js:
//   /work/, /work/<id>/, /resume/, /404.html, robots.txt, sitemap.xml,
//   assets/meta/og.png, and a versioned service worker precache manifest.
// The runtime stays dependency-free; this is a build-time Node script.

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { renderOG } = require('./png');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const SITE_URL = 'https://mohammedyasin.vercel.app';

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
}

async function loadConfig() {
    const source = fs.readFileSync(path.join(PUBLIC, 'js', 'config.js'), 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-config-'));
    const file = path.join(dir, 'config.mjs');
    fs.writeFileSync(file, source);
    try {
        return await import(pathToFileURL(file).href);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

const DEFAULT_ACCENT = { accent: '#ff2a4d', color: '#D81F3F', ink: '#FFF3F4' };

function channel(hex, i) {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
    return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

function contrast(a, b) {
    const x = luminance(a);
    const y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Button label colour: the project's ink when it is legible on the solid
// colour, otherwise whichever of near-black / white reads better.
function readableInk(solid, ink) {
    if (contrast(solid, ink) >= 4.5) return ink;
    return contrast(solid, '#000000') >= contrast(solid, '#ffffff') ? '#000000' : '#ffffff';
}

function accentStyle(project) {
    const a = project || DEFAULT_ACCENT;
    return `--accent:${a.accent};--solid:${a.color};--accent-ink:${readableInk(a.color, a.ink)}`;
}

function nav(active = '') {
    const link = (href, label, key) =>
        `<a class="chip" href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<header class="bar">
    <p class="brand"><a href="/" aria-label="Mohammed Yasin — home">Mohammed Yasin</a><span>Security Engineer</span></p>
    <nav class="bar-actions" aria-label="Primary">
        ${link('/work/', 'Work', 'work')}
        ${link('/resume/', 'Résumé', 'resume')}
        <button type="button" id="btn-theme" class="chip chip-icon" aria-label="Switch to light theme" aria-pressed="false" hidden>
            <svg class="icon-sun" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g></svg>
            <svg class="icon-moon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z" fill="currentColor"/></svg>
        </button>
    </nav>
</header>`;
}

function footer(owner) {
    return `<footer class="site-footer">
    <p>${escapeHtml(owner.role)} · ${escapeHtml(owner.location)}</p>
    <p>
        <a href="mailto:${escapeAttr(owner.email)}">${escapeHtml(owner.email)}</a>
        <span aria-hidden="true"> / </span>
        <a href="${escapeAttr(owner.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <span aria-hidden="true"> / </span>
        <a href="${escapeAttr(owner.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <span aria-hidden="true"> / </span>
        <a href="${escapeAttr(owner.twitter)}" target="_blank" rel="noopener noreferrer">X</a>
    </p>
</footer>`;
}

function shell({ title, description, canonical, body, ogImage = `${SITE_URL}/assets/meta/og.png`, structuredData = null, active = '', noindex = false, project = null }) {
    const jsonLd = structuredData
        ? `\n    <script type="application/ld+json">${JSON.stringify(structuredData)}</script>`
        : '';
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#0d0809">
    <meta name="color-scheme" content="dark light">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeAttr(description)}">
    ${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow">'}
    <link rel="canonical" href="${escapeAttr(canonical)}">
    <meta property="og:site_name" content="Mohammed Yasin">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${escapeAttr(title)}">
    <meta property="og:description" content="${escapeAttr(description)}">
    <meta property="og:url" content="${escapeAttr(canonical)}">
    <meta property="og:image" content="${escapeAttr(ogImage)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="Mohammed Yasin — Security Engineer and Digital Architect">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeAttr(title)}">
    <meta name="twitter:description" content="${escapeAttr(description)}">
    <meta name="twitter:image" content="${escapeAttr(ogImage)}">
    <meta name="twitter:site" content="@yasindce1998">
    <meta name="twitter:creator" content="@yasindce1998">
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="icon" href="/assets/meta/icon-192.png" sizes="192x192">
    <link rel="apple-touch-icon" href="/assets/meta/apple-touch-icon.png">
    <link rel="preload" href="/fonts/anybody-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/space-mono-400.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/css/static.css">
    <script src="/js/theme-init.js"></script>${jsonLd}
</head>
<body style="${accentStyle(project)}">
    <a class="skip-link" href="#main">Skip to content</a>
    ${nav(active)}
    <main id="main" tabindex="-1">
${body}
    </main>
    ${footer({ role: 'Security Engineer & Digital Architect', location: 'Bengaluru, India', email: 'yasindce1998@gmail.com', github: 'https://github.com/yasindce1998', linkedin: 'https://linkedin.com/in/mohammed-yasin-4660b9206', twitter: 'https://x.com/yasindce1998' })}
    <script src="/js/static.js" defer></script>
    <script src="/js/static-theme.js" defer></script>
</body>
</html>
`;
}

function headlineHtml(project) {
    return project.headline.split('/').map(part => `<span>${escapeHtml(part.trim())}</span>`).join('');
}

function statsHtml(project) {
    return `<dl class="case-stats">
        ${project.stats.map(st => `<div><dt>${escapeHtml(st.label)}</dt><dd>${escapeHtml(st.value)}</dd></div>`).join('\n        ')}
    </dl>`;
}

function tagsHtml(project) {
    return `<ul class="tag-list" aria-label="Technology">
        ${project.tags.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
    </ul>`;
}

function projectCard(project) {
    return `<article class="work-card" style="${accentStyle(project)}">
    <div class="work-card-top">
        <span class="eyebrow">${escapeHtml(project.num)} // ${escapeHtml(project.category)}</span>
        <span class="muted">${escapeHtml(project.status)} · ${escapeHtml(project.year)}</span>
    </div>
    <h2><a href="/work/${escapeAttr(project.id)}/">${escapeHtml(project.title)}</a></h2>
    <p class="work-headline">${headlineHtml(project)}</p>
    <p class="work-tagline">${escapeHtml(project.tagline)}</p>
    <p>${escapeHtml(project.subtitle)}</p>
    ${tagsHtml(project)}
    <a class="chip chip-solid" href="/work/${escapeAttr(project.id)}/">Read case study <span aria-hidden="true">↗</span></a>
</article>`;
}

function workIndex({ projects, site, about }) {
    const body = `        <section class="page-intro">
            <p class="eyebrow">Selected work</p>
            <h1>Security engineering, from ring 0 to cloud.</h1>
            <p class="lede">${escapeHtml(about.summary)}</p>
        </section>
        <section class="work-grid" aria-label="Projects">
            ${projects.map(projectCard).join('\n            ')}
        </section>
        <section class="cta-row">
            <a class="chip chip-solid" href="/resume/">View résumé</a>
            <a class="chip" href="/">Open the interactive portfolio</a>
        </section>`;
    return shell({
        title: `Selected Work — Mohammed Yasin`,
        description: 'Open-source security engineering projects across eBPF, Linux kernel research, Kubernetes offense, AI agent containment, firmware, telecom, and runtime defense.',
        canonical: `${site.url}/work/`,
        body,
        active: 'work',
        structuredData: {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Selected Work — Mohammed Yasin',
            url: `${site.url}/work/`,
            mainEntity: {
                '@type': 'ItemList',
                itemListElement: projects.map((p, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    url: `${site.url}/work/${p.id}/`,
                    name: p.title
                }))
            }
        }
    });
}

function projectPage({ project, prev, next, site, owner }) {
    const desc = project.description;
    const pagerLink = (target, cls, label) =>
        `<a class="${cls}" style="${accentStyle(target)}" href="/work/${escapeAttr(target.id)}/"><span class="muted">${label}</span><strong>${escapeHtml(target.title)}</strong><span class="pager-tag">${escapeHtml(target.tagline)}</span></a>`;
    const body = `        <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a> <span aria-hidden="true">/</span>
            <a href="/work/">Work</a> <span aria-hidden="true">/</span>
            <span aria-current="page">${escapeHtml(project.title)}</span>
        </nav>
        <article class="case-study">
            <header class="case-head">
                <p class="eyebrow">${escapeHtml(project.num)} // ${escapeHtml(project.category)} · ${escapeHtml(project.year)} · ${escapeHtml(project.status)}</p>
                <h1>${escapeHtml(project.title)}</h1>
                <p class="case-headline">${headlineHtml(project)}</p>
                <p class="lede">${escapeHtml(project.tagline)}</p>
                ${tagsHtml(project)}
            </header>

            ${statsHtml(project)}

            <div class="case-grid">
                <section>
                    <h2>Overview</h2>
                    <p>${escapeHtml(desc)}</p>

                    <h2>What it does</h2>
                    <pre class="terminal-lines" aria-label="Example terminal output">${project.logs.map(l => escapeHtml(l)).join('\n')}</pre>
                </section>
                <aside class="case-meta">
                    <dl>
                        <div><dt>Focus</dt><dd>${escapeHtml(project.focus)}</dd></div>
                        <div><dt>Year</dt><dd>${escapeHtml(project.year)}</dd></div>
                        <div><dt>Status</dt><dd>${escapeHtml(project.status)}</dd></div>
                        <div><dt>Repository</dt><dd><a href="${escapeAttr(project.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(project.url.replace('https://', ''))}</a></dd></div>
                    </dl>
                    <a class="chip chip-solid" href="${escapeAttr(project.url)}" target="_blank" rel="noopener noreferrer">View source <span aria-hidden="true">↗</span></a>
                </aside>
            </div>

            <nav class="project-pager" aria-label="More projects">
                ${prev ? pagerLink(prev, 'pager-prev', '← Previous') : ''}
                ${next ? pagerLink(next, 'pager-next', 'Next →') : ''}
            </nav>
            <p class="back-link"><a class="chip" href="/work/">← All work</a></p>
        </article>`;
    return shell({
        title: `${project.title} — Mohammed Yasin`,
        description: `${project.tagline} ${project.subtitle}`,
        canonical: `${site.url}/work/${project.id}/`,
        body,
        active: 'work',
        project,
        structuredData: {
            '@context': 'https://schema.org',
            '@type': 'SoftwareSourceCode',
            name: project.title,
            description: desc,
            codeRepository: project.url,
            programmingLanguage: project.tags.join(', '),
            author: { '@type': 'Person', name: owner.name, url: site.url },
            dateCreated: project.year,
            keywords: project.tags.join(', '),
            url: `${site.url}/work/${project.id}/`
        }
    });
}

function resumePage({ owner, about, experience, clients, projects, skills, site }) {
    const body = `        <section class="resume-head">
            <p class="eyebrow">Résumé</p>
            <h1>${escapeHtml(owner.name)}</h1>
            <p class="lede">${escapeHtml(owner.role)} · ${escapeHtml(owner.location)}</p>
            <p class="contact-line">
                <a href="mailto:${escapeAttr(owner.email)}">${escapeHtml(owner.email)}</a>
                <span aria-hidden="true"> / </span>
                <a href="${escapeAttr(owner.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
                <span aria-hidden="true"> / </span>
                <a href="${escapeAttr(owner.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                <span aria-hidden="true"> / </span>
                <a href="${escapeAttr(owner.leetcode)}" target="_blank" rel="noopener noreferrer">LeetCode</a>
            </p>
            <p class="no-print"><button class="chip chip-solid" type="button" data-print>Print / Save as PDF</button></p>
        </section>

        <section class="resume-section">
            <h2>Summary</h2>
            <p>${escapeHtml(about.summary)}</p>
            <dl class="case-stats stat-row">
                ${about.stats.map(s => `<div><dt>${escapeHtml(s.label)}</dt><dd>${escapeHtml(s.value)}</dd></div>`).join('')}
            </dl>
        </section>

        <section class="resume-section">
            <h2>Experience</h2>
            <ol class="timeline">
                ${experience.map(e => `<li><div><strong>${escapeHtml(e.role)}</strong><span class="muted">${escapeHtml(e.company)}</span></div><span class="period">${escapeHtml(e.period)}</span></li>`).join('')}
            </ol>
        </section>

        <section class="resume-section">
            <h2>Selected client work</h2>
            <ul class="client-list">
                ${clients.map(c => `<li><strong>${escapeHtml(c.client)}</strong> <span class="muted">via ${escapeHtml(c.via)}</span><p>${escapeHtml(c.note)}</p></li>`).join('')}
            </ul>
        </section>

        <section class="resume-section">
            <h2>Open-source &amp; research</h2>
            <ul class="project-list">
                ${projects.map(p => `<li><a href="/work/${escapeAttr(p.id)}/"><strong>${escapeHtml(p.title)}</strong></a> — ${escapeHtml(p.tagline)}<span class="muted"> · ${escapeHtml(p.tags.join(', '))}</span></li>`).join('')}
            </ul>
        </section>

        <section class="resume-section">
            <h2>Skills</h2>
            <ul class="tag-list">${skills.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
        </section>

        <p class="resume-note no-print">This page is print-optimised. Use <strong>Print / Save as PDF</strong> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>P</kbd>. A downloadable PDF is not bundled because it would duplicate this source of truth.</p>`;
    return shell({
        title: `Résumé — Mohammed Yasin`,
        description: `${owner.name} — ${owner.role}. Experience across IBM, EPAM, Infosys, and AccuKnox; eBPF, Rust, Golang, Kubernetes, and security engineering.`,
        canonical: `${site.url}/resume/`,
        body,
        active: 'resume',
        structuredData: {
            '@context': 'https://schema.org',
            '@type': 'Person',
            name: owner.name,
            jobTitle: owner.role,
            email: `mailto:${owner.email}`,
            url: `${site.url}/resume/`,
            address: { '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressCountry: 'IN' },
            sameAs: [owner.github, owner.linkedin, owner.twitter, owner.leetcode],
            knowsAbout: skills
        }
    });
}

function notFoundPage({ owner, site }) {
    const body = `        <section class="page-intro compact">
            <p class="eyebrow">404 // Route not found</p>
            <h1>That route does not exist.</h1>
            <p class="lede">The link may be old, or the project may have moved. Try the work index or the interactive portfolio.</p>
            <div class="cta-row">
                <a class="chip chip-solid" href="/work/">Browse work</a>
                <a class="chip" href="/">Open portfolio</a>
            </div>
            <p class="muted">Still stuck? <a href="mailto:${escapeAttr(owner.email)}">${escapeHtml(owner.email)}</a></p>
        </section>`;
    return shell({
        title: '404 — Mohammed Yasin',
        description: 'Page not found.',
        canonical: `${site.url}/404.html`,
        body,
        active: '',
        noindex: true
    });
}

// Static list injected into index.html so the no-JS and fallback experiences
// are generated from the same config as the interactive vortex.
function projectListMarkup(projects, { heading = 'Selected work' } = {}) {
    return `<div class="fallback-projects">
    <h2>${escapeHtml(heading)}</h2>
    <ul>
        ${projects.map(p => `<li><a href="/work/${escapeAttr(p.id)}/"><strong>${escapeHtml(p.title)}</strong></a> — ${escapeHtml(p.tagline)}</li>`).join('\n        ')}
    </ul>
</div>`;
}

function injectIndex({ projects, about, owner }) {
    const file = path.join(PUBLIC, 'index.html');
    let html = fs.readFileSync(file, 'utf8');
    const list = projectListMarkup(projects);
    const noJs = `<noscript>
    <style>
        html, body { overflow: auto !important; height: auto !important; }
        #vx, .vx, .skip-link { display: none !important; }
        .nojs-page { display: block; position: relative; max-width: 760px; margin: 0 auto; padding: 72px 24px 96px; }
    </style>
    <div class="nojs-page">
        <p class="fallback-kicker">[ NO JAVASCRIPT ]</p>
        <h1>Mohammed Yasin</h1>
        <p class="fallback-role">${escapeHtml(owner.role)} · ${escapeHtml(owner.location)}</p>
        <p>${escapeHtml(about.summary)}</p>
        ${projectListMarkup(projects, { heading: 'Selected work' })}
        <p><a href="/resume/">Résumé</a> · <a href="mailto:${escapeAttr(owner.email)}">Email</a> · <a href="${escapeAttr(owner.github)}">GitHub</a> · <a href="${escapeAttr(owner.linkedin)}">LinkedIn</a></p>
        <p class="muted">The interactive WebGL vortex needs JavaScript. Every project above has a crawlable page.</p>
    </div>
</noscript>`;

    html = replaceBetween(html, 'BUILD:NOJS', noJs);
    html = replaceBetween(html, 'BUILD:FALLBACK-PROJECTS', projectListMarkup(projects));
    html = html.replaceAll('__SITE_URL__', SITE_URL);
    fs.writeFileSync(file, html);
    return { list };
}

function replaceBetween(source, marker, replacement) {
    const re = new RegExp(`(<!-- ${marker}:START -->)[\\s\\S]*?(<!-- ${marker}:END -->)`);
    if (!re.test(source)) throw new Error(`Missing ${marker} markers in index.html`);
    return source.replace(re, `$1\n${replacement}\n$2`);
}

function walk(dir, base = PUBLIC, out = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walk(full, base, out);
        } else {
            out.push(full);
        }
    }
    return out;
}

function assetUrl(file) {
    let rel = path.relative(PUBLIC, file).split(path.sep).join('/');
    if (rel === 'index.html') return '/';
    if (rel.endsWith('/index.html')) rel = rel.slice(0, -'index.html'.length);
    return `/${rel}`;
}

function collectPrecache() {
    const exts = new Set(['.html', '.css', '.js', '.woff2', '.png', '.webmanifest', '.svg']);
    return walk(PUBLIC)
        .filter(f => !f.endsWith(`${path.sep}sw.js`))
        .filter(f => exts.has(path.extname(f)))
        .map(assetUrl)
        .filter(u => u !== '/404.html')
        .sort();
}

function writeServiceWorker(site) {
    const assets = collectPrecache();
    const hash = crypto.createHash('sha256');
    for (const url of assets) {
        const rel = url === '/' ? 'index.html' : url.endsWith('/') ? `${url.slice(1)}index.html` : url.slice(1);
        const file = path.join(PUBLIC, rel);
        hash.update(url);
        hash.update(fs.readFileSync(file));
    }
    const version = hash.digest('hex').slice(0, 12);
    const source = `// Generated by scripts/build-static.js. Do not edit by hand.
const VERSION = '${version}';
const CACHE = 'portfolio-' + VERSION;
const PRECACHE = ${JSON.stringify(assets, null, 4)};

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE)
            .then((cache) => cache.addAll(PRECACHE))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE).then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(request).then((cached) => cached || caches.match('/')))
        );
        return;
    }

    if (url.pathname.startsWith('/js/') || url.pathname.startsWith('/css/') ||
        url.pathname.startsWith('/fonts/') || url.pathname.startsWith('/assets/')) {
        event.respondWith(
            caches.match(request).then((cached) => cached || fetch(request).then((response) => {
                if (response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy));
                }
                return response;
            }))
        );
    }
});
`;
    fs.writeFileSync(path.join(PUBLIC, 'sw.js'), source);
    return { version, assets };
}

function writeSitemap(site, projects) {
    const urls = ['/', '/work/', '/resume/', ...projects.map(p => `/work/${p.id}/`)];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `    <url><loc>${site.url}${u}</loc></url>`).join('\n')}
</urlset>
`;
    fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), xml);
}

function writeRobots(site) {
    fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
}

function writeFile(rel, content) {
    const file = path.join(PUBLIC, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
}

async function main() {
    const config = await loadConfig();
    const projects = config.PROJECTS;
    const owner = config.OWNER;
    const site = config.SITE || { url: SITE_URL, title: '', description: '', locale: 'en_US' };

    const about = config.ABOUT;
    const experience = config.EXPERIENCE;
    const clients = config.CLIENT_WORK;
    const skills = config.SKILLS || [];

    // Root JSON-LD and canonical are maintained in index.html; static pages
    // get their own generated metadata below.
    writeFile('work/index.html', workIndex({ projects, site, about }));
    projects.forEach((project, i) => {
        writeFile(
            path.join('work', project.id, 'index.html'),
            projectPage({
                project,
                prev: projects[(i - 1 + projects.length) % projects.length],
                next: projects[(i + 1) % projects.length],
                site,
                owner
            })
        );
    });
    writeFile('resume/index.html', resumePage({ owner, about, experience, clients, projects, skills, site }));
    writeFile('404.html', notFoundPage({ owner, site }));
    writeSitemap(site, projects);
    writeRobots(site);
    injectIndex({ projects, about, owner });

    const og = renderOG();
    writeFile(path.join('assets', 'meta', 'og.png'), og);

    const sw = writeServiceWorker(site);
    console.log(`Generated ${projects.length} project pages, /work/, /resume/, /404.html, robots.txt, sitemap.xml, og.png`);
    console.log(`Service worker portfolio-${sw.version} precaches ${sw.assets.length} assets`);

    // Fail the build if an obvious content/config mismatch slips through.
    const indexHtml = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
    for (const p of projects) {
        if (!indexHtml.includes(`/work/${p.id}/`)) throw new Error(`index fallback missing ${p.title}`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});

// End-to-end smoke suite for the interactive experience and the static layer.
// Uses the Playwright library directly so the repo has one test entry point:
//   npm run test:e2e
//
// In CI, `npx playwright install chromium` provides the browser. Locally you
// can point at an existing Chromium with PLAYWRIGHT_CHROMIUM_EXECUTABLE.
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const PORT = 7900 + Math.floor(Math.random() * 80);
const BASE = `http://127.0.0.1:${PORT}`;
const HOST = '127.0.0.1';

function loadPlaywright() {
    const candidates = [
        'playwright',
        process.env.PLAYWRIGHT_MODULE,
        '/home/yasin/.npm/_npx/9833c18b2d85bc59/node_modules/playwright'
    ].filter(Boolean);
    for (const candidate of candidates) {
        try {
            return require(candidate);
        } catch (e) { /* try next */ }
    }
    throw new Error('Playwright is not installed. Run `npm install` and `npx playwright install chromium`.');
}

// BROWSER=firefox | webkit runs the same checks on another engine; default is Chromium.
function pickEngine() {
    const { chromium, firefox, webkit } = loadPlaywright();
    if (process.env.BROWSER === 'firefox') return firefox;
    if (process.env.BROWSER === 'webkit') return webkit;
    return chromium;
}

function loadConfig() {
    const source = fs.readFileSync(path.join(PUBLIC, 'js', 'config.js'), 'utf8');
    const file = path.join(__dirname, '.config.tmp.mjs');
    fs.writeFileSync(file, source);
    return import(`file://${file}?t=${Date.now()}`).finally(() => fs.rmSync(file, { force: true }));
}

// Playwright version updates can change the browser revision it expects. When
// the exact revision is unavailable but another Chromium build is in the local
// cache, use that instead of failing before the suite starts.
function findLocalChromium() {
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
    if (!fs.existsSync(cache)) return undefined;
    const candidates = fs.readdirSync(cache)
        .filter(name => /^chromium-\d+$/.test(name))
        .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const name of candidates) {
        for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
            const file = path.join(cache, name, rel);
            if (fs.existsSync(file)) return file;
        }
    }
    return undefined;
}

function waitForServer(url, timeout = 15000) {
    const started = Date.now();
    return new Promise((resolve, reject) => {
        const tick = async () => {
            try {
                const response = await fetch(url);
                if (response.ok) return resolve();
            } catch (e) { /* not ready */ }
            if (Date.now() - started > timeout) return reject(new Error(`server did not start: ${url}`));
            setTimeout(tick, 100);
        };
        tick();
    });
}

const results = [];
async function check(name, fn) {
    try {
        await fn();
        results.push({ name, ok: true });
        console.log(`  ✓ ${name}`);
    } catch (error) {
        results.push({ name, ok: false, error });
        console.log(`  ✗ ${name}: ${error.message}`);
    }
}

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message) {
    if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

async function main() {
    const config = await loadConfig();
    const { chromium } = loadPlaywright();
    const executablePath = process.env.BROWSER && process.env.BROWSER !== 'chromium' ? undefined : findLocalChromium();
    const server = spawn(process.execPath, ['server.js'], {
        cwd: ROOT,
        env: { ...process.env, PORT: String(PORT), HOST, ROOT: PUBLIC },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    let serverOutput = '';
    server.stdout.on('data', (d) => { serverOutput += d; });
    server.stderr.on('data', (d) => { serverOutput += d; });

    try {
        await waitForServer(`${BASE}/`);

        console.log('\nHTTP / static routes');
        const routes = ['/', '/work/', '/resume/', '/404.html', '/robots.txt', '/sitemap.xml', '/sw.js', '/assets/meta/og.png'];
        for (const project of config.PROJECTS) routes.push(`/work/${project.id}/`);
        for (const route of routes) {
            await check(`GET ${route}`, async () => {
                const response = await fetch(BASE + route);
                assertEqual(response.status, 200, 'status');
                const type = response.headers.get('content-type') || '';
                if (route === '/') assert(type.includes('text/html'), 'html content type');
                if (route.endsWith('.js')) assert(type.includes('javascript'), 'js content type');
                if (route.endsWith('.xml')) assert(type.includes('xml'), 'xml content type');
            });
        }

        await check('unknown route returns generated 404 page', async () => {
            const response = await fetch(`${BASE}/definitely-not-a-route`);
            assertEqual(response.status, 404, 'status');
            const body = await response.text();
            assert(body.includes('That route does not exist.'), '404 body');
        });

        await check('security and cache headers are present', async () => {
            const response = await fetch(`${BASE}/`);
            const csp = response.headers.get('content-security-policy') || '';
            assert(csp.includes("script-src 'self'"), 'CSP script-src');
            assertEqual(response.headers.get('x-content-type-options'), 'nosniff', 'nosniff');
            assert(response.headers.get('cache-control').includes('no-cache'), 'html cache policy');
        });

        const engine = pickEngine();
        const browser = await engine.launch(!process.env.BROWSER || process.env.BROWSER === 'chromium' ? {
            executablePath,
            args: [
                '--no-sandbox',
                '--use-angle=swiftshader',
                '--enable-unsafe-swiftshader',
                '--disable-gpu-sandbox'
            ]
        } : { headless: true });
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await context.newPage();
        const consoleProblems = [];
        page.on('console', (message) => {
            // WebKit warns that the page is not cross-origin isolated. The app
            // never uses SharedArrayBuffer, so COEP is deliberately not set.
            if (/cross-origin isolated/.test(message.text())) return;
            if (message.type() === 'error' || message.type() === 'warning') {
                consoleProblems.push(`${message.type()}: ${message.text()}`);
            }
        });
        const pageErrors = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        console.log('\nInteractive experience');
        const BASE_TITLE = 'Mohammed Yasin — Security Engineer & Digital Architect';
        const TOTAL = config.PROJECTS.length;
        const waitOpts = { timeout: 30000 };
        await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
        await check('pre-JS brand heading is present and visible', async () => {
            const brand = page.locator('h1.brand');
            assert((await brand.textContent()).includes('Mohammed Yasin'), 'brand text');
            assert(await brand.isVisible(), 'brand is visible');
        });

        await page.waitForFunction(() => {
            const root = document.documentElement;
            return window.__portfolioBoot === 'ready' ||
                root.classList.contains('no-webgl') ||
                root.classList.contains('boot-timeout');
        }, null, { timeout: 60000 });
        await page.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });

        await check('WebGL boot completes with the vortex stage mounted', async () => {
            assertEqual(await page.evaluate(() => window.__portfolioBoot), 'ready', 'boot state');
            assert(!(await page.evaluate(() => document.documentElement.classList.contains('no-webgl'))), 'no-webgl class');
            assert(await page.locator('#stage').isVisible(), 'canvas visible');
            assert(await page.locator('.bar').isVisible(), 'header bar visible');
            assertEqual(await page.evaluate(() => typeof window.__vortex.goTo), 'function', '__vortex hook');
            assertEqual(await page.evaluate(() => getComputedStyle(document.getElementById('vx')).getPropertyValue('--n').trim()), String(TOTAL), '--n project count');
        });

        await check('caption shows project 01 with a counter and a title', async () => {
            await page.waitForFunction(() => document.getElementById('cap-title').textContent.trim().length > 0);
            const counter = await page.evaluate(() => ({
                tens: document.querySelector('#roll-tens .roll-strip').style.getPropertyValue('--d'),
                ones: document.querySelector('#roll-ones .roll-strip').style.getPropertyValue('--d'),
                total: document.getElementById('counter-total').textContent.trim()
            }));
            assertEqual(counter.tens, '0', 'tens digit');
            assertEqual(counter.ones, '1', 'ones digit');
            assertEqual(counter.total, `/ ${String(TOTAL).padStart(2, '0')}`, 'total');
            assert((await page.locator('#cap-brand').textContent()).trim() === config.PROJECTS[0].title, 'brand is first project');
            assert(await page.locator('#cap-title').isVisible(), 'caption title visible');
            assert(await page.locator('#cap-open').isVisible(), 'open button visible');
            assertEqual(await page.locator('#meter .tick').count(), TOTAL, 'meter ticks');
        });

        await check('keyboard ArrowRight moves to the next project', async () => {
            const before = await page.locator('#sr-status').textContent();
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(
                (previous) => document.getElementById('sr-status').textContent !== previous,
                before,
                waitOpts
            );
            const after = await page.locator('#sr-status').textContent();
            assert(after.startsWith(`2 of ${TOTAL}`), `status: ${after}`);
            assertEqual((await page.locator('#cap-brand').textContent()).trim(), config.PROJECTS[1].title, 'caption brand');
        });

        await check('clicking a meter tick goes to that project', async () => {
            const target = 3;
            await page.locator('#meter .tick').nth(target).click();
            await page.waitForFunction((i) => window.__vortex.state.active === i, target, waitOpts);
            assertEqual((await page.locator('#cap-brand').textContent()).trim(), config.PROJECTS[target].title, 'caption brand');
            assertEqual(await page.locator('#meter .tick').nth(target).getAttribute('aria-current'), 'true', 'tick aria-current');
        });

        await check('case study dialog opens with full-page and source links', async () => {
            const current = (await page.locator('#cap-brand').textContent()).trim();
            await page.locator('#cap-open').click();
            await page.waitForFunction(() => window.__vortex.state.caseOpen && document.getElementById('case').open, null, waitOpts);
            assertEqual((await page.locator('#case-title').textContent()).trim(), current, 'case title');
            const fullPage = await page.locator('#case-full').getAttribute('href');
            assert(/^\/work\/[a-z0-9-]+\/$/.test(fullPage), `full page link: ${fullPage}`);
            const source = await page.locator('#case-source').getAttribute('href');
            assert(source.startsWith('https://github.com/'), `source link: ${source}`);
            assertEqual(await page.title(), `${current} — Mohammed Yasin`, 'document title updated');
            assert(await page.locator('#case-stats dd').count() > 0, 'stats rendered');
        });

        await check('Escape closes the case study and restores title and focus', async () => {
            await page.keyboard.press('Escape');
            await page.waitForFunction(
                () => !window.__vortex.state.caseOpen && !document.getElementById('case').open,
                null,
                waitOpts
            );
            assertEqual(await page.title(), BASE_TITLE, 'document title restored');
            assertEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'cap-open', 'focus returned to the opener');
        });

        await check('index dialog lists every project and navigates', async () => {
            await page.locator('#btn-index').click();
            await page.waitForFunction(() => document.getElementById('index').open);
            assertEqual(await page.locator('#index-list .index-item').count(), TOTAL, 'index items');
            const target = 5;
            await page.locator('#index-list .index-item').nth(target).click();
            await page.waitForFunction(() => !document.getElementById('index').open);
            await page.waitForFunction((i) => window.__vortex.state.active === i, target, waitOpts);
            assertEqual((await page.locator('#cap-brand').textContent()).trim(), config.PROJECTS[target].title, 'caption brand');
        });

        await check('Escape closes the index dialog', async () => {
            await page.locator('#btn-index').click();
            await page.waitForFunction(() => document.getElementById('index').open);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.getElementById('index').open);
            await page.locator('#btn-index').click();
            await page.locator('#index-close').click();
            await page.waitForFunction(() => !document.getElementById('index').open);
        });

        await check('contact popover opens with a mailto link', async () => {
            await page.locator('#btn-contact').click();
            await page.waitForSelector('#contact:popover-open');
            const href = await page.locator('#contact-mail').getAttribute('href');
            assert(/^mailto:[^@\s]+@[^@\s]+$/.test(href), `mailto: ${href}`);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.querySelector('#contact:popover-open'));
        });

        await check('theme toggle flips data-theme and persists the choice', async () => {
            const initial = await page.evaluate(() => document.documentElement.dataset.theme);
            assertEqual(initial, 'dark', 'default theme');
            await page.locator('#btn-theme').click();
            assertEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'light', 'theme after toggle');
            assertEqual(await page.evaluate(() => localStorage.getItem('rw-theme')), 'light', 'stored theme');
            assertEqual(await page.locator('#btn-theme').getAttribute('aria-pressed'), 'true', 'aria-pressed');
            await page.reload({ waitUntil: 'domcontentloaded' });
            assertEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'light', 'theme restored after reload');
            await page.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await page.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await page.locator('#btn-theme').click();
            assertEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'theme toggled back');
            assertEqual(await page.evaluate(() => localStorage.getItem('rw-theme')), 'dark', 'stored dark theme');
        });

        await check('no horizontal overflow at desktop, tablet, and phone sizes', async () => {
            for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [360, 740]]) {
                await page.setViewportSize({ width, height });
                await page.waitForTimeout(250);
                const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
                assert(overflow <= 1, `horizontal overflow at ${width}x${height}: ${overflow}px`);
                assert(await page.locator('#cap-title').isVisible(), `caption visible at ${width}x${height}`);
            }
        });

        await check('no console errors or page exceptions', async () => {
            assertEqual(pageErrors.length, 0, `page errors: ${pageErrors.join(' | ')}`);
            assertEqual(consoleProblems.length, 0, `console problems: ${consoleProblems.join(' | ')}`);
        });

        await check('service worker is not registered on localhost by default', async () => {
            const count = await page.evaluate(async () => {
                if (!navigator.serviceWorker) return 0;
                const regs = await navigator.serviceWorker.getRegistrations();
                return regs.length;
            });
            assertEqual(count, 0, 'registration count');
        });

        await check('deep link opens the matching case study', async () => {
            const deep = await context.newPage();
            await deep.goto(`${BASE}/#/neurontrace`, { waitUntil: 'domcontentloaded' });
            await deep.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await deep.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await deep.waitForFunction(() => window.__vortex.state.caseOpen && document.getElementById('case').open, null, waitOpts);
            assertEqual((await deep.locator('#case-title').textContent()).trim(), 'NeuronTrace', 'deep-linked project');
            assertEqual(await deep.title(), 'NeuronTrace — Mohammed Yasin', 'document title');
            assertEqual(await deep.locator('#case-full').getAttribute('href'), '/work/neurontrace/', 'full case link');
            await deep.close();
        });

        await check('opening counter covers the stage until it parts, then clears', async () => {
            const opening = await context.newPage();
            await opening.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await opening.waitForFunction(() => !document.getElementById('loader').hidden, null, { timeout: 15000 });
            const covered = await opening.evaluate(() => {
                const r = document.getElementById('loader').getBoundingClientRect();
                return r.width > 0 && getComputedStyle(document.getElementById('loader')).pointerEvents !== 'none';
            });
            assert(covered, 'loader should block input while counting');
            await opening.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            assertEqual(await opening.evaluate(() => getComputedStyle(document.getElementById('btn-index')).pointerEvents), 'auto', 'chrome clickable after opening');
            assertEqual(await opening.evaluate(() => sessionStorage.getItem('rw-intro')), '1', 'intro marked as seen');
            await opening.reload({ waitUntil: 'domcontentloaded' });
            assert(await opening.evaluate(() => document.getElementById('loader').classList.contains('is-quick')), 'repeat visit uses the short opening');
            await opening.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await opening.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await opening.close();
        });

        await check('sound toggle starts off and remembers its choice', async () => {
            const sound = await context.newPage();
            await sound.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await sound.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await sound.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            assertEqual(await sound.locator('#btn-sound').getAttribute('aria-pressed'), 'false', 'sound off by default');
            await sound.locator('#btn-sound').click();
            assertEqual(await sound.locator('#btn-sound').getAttribute('aria-pressed'), 'true', 'sound on after click');
            await sound.reload({ waitUntil: 'domcontentloaded' });
            await sound.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            assertEqual(await sound.locator('#btn-sound').getAttribute('aria-pressed'), 'true', 'choice persisted');
            await sound.locator('#btn-sound').click();
            await sound.close();
        });

        await check('scroll cue appears, is inert, and dismisses on wheel for the session', async () => {
            const fresh = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const hint = await fresh.newPage();
            await hint.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await hint.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await hint.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await hint.waitForSelector('.scroll-hint.on', { timeout: 10000 });
            assertEqual(await hint.locator('.scroll-hint').getAttribute('aria-hidden'), 'true', 'cue is decorative');
            assertEqual(await hint.evaluate(() => getComputedStyle(document.querySelector('.scroll-hint')).pointerEvents), 'none', 'cue ignores pointer');
            await hint.mouse.move(640, 400);
            await hint.mouse.wheel(0, 200);
            await hint.waitForFunction(() => !document.querySelector('.scroll-hint'), null, { timeout: 5000 });
            assertEqual(await hint.evaluate(() => sessionStorage.getItem('rw-scroll-hint')), '1', 'dismissal remembered');
            await hint.reload({ waitUntil: 'domcontentloaded' });
            await hint.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await hint.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await hint.waitForTimeout(1500);
            assertEqual(await hint.locator('.scroll-hint').count(), 0, 'cue stays gone this session');
            await fresh.close();
        });

        await check('meter ticks reveal a label on hover and the sound toggle gets a one-time hint', async () => {
            const fresh = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const tip = await fresh.newPage();
            await tip.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await tip.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await tip.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            const label = (i) => tip.evaluate((n) => {
                const t = document.querySelectorAll('#meter .tick')[n];
                return { text: t.dataset.label, opacity: getComputedStyle(t, '::before').opacity, aria: t.getAttribute('aria-label') };
            }, i);
            const before = await label(2);
            assertEqual(before.text, `03 ${config.PROJECTS[2].title}`, 'tick label text');
            assert(before.aria.startsWith('Go to '), 'aria-label preserved');
            assertEqual(before.opacity, '0', 'label hidden at rest');
            await tip.locator('#meter .tick').nth(2).hover();
            await tip.waitForFunction(() => getComputedStyle(document.querySelectorAll('#meter .tick')[2], '::before').opacity === '1', null, { polling: 100, timeout: 30000 });
            assertEqual(await tip.getAttribute('#btn-sound', 'title'), 'Turn on sound effects', 'sound title');
            assert(await tip.evaluate(() => document.getElementById('btn-sound').classList.contains('sound-hint')), 'first-visit sound hint');
            await tip.locator('#btn-sound').hover();
            assert(!(await tip.evaluate(() => document.getElementById('btn-sound').classList.contains('sound-hint'))), 'hint stops on hover');
            await tip.reload({ waitUntil: 'domcontentloaded' });
            await tip.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await tip.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            assert(!(await tip.evaluate(() => document.getElementById('btn-sound').classList.contains('sound-hint'))), 'hint not repeated');
            await fresh.close();
        });

        await check('reduced motion still boots and shows the caption', async () => {
            const reduced = await context.newPage();
            await reduced.emulateMedia({ reducedMotion: 'reduce' });
            await reduced.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await reduced.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await reduced.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await reduced.waitForFunction(() => document.getElementById('cap-title').textContent.trim().length > 0);
            assert(await reduced.locator('#cap-title').isVisible(), 'caption title visible');
            assert(await reduced.evaluate(() => window.__vortex.state.reduced), 'reduced flag set');
            await reduced.keyboard.press('ArrowRight');
            await reduced.waitForFunction(() => window.__vortex.state.active === 1, null, waitOpts);
            await reduced.close();
        });

        await check('?quality override pins the render scale without resizing the canvas', async () => {
            const pinned = await context.newPage();
            await pinned.goto(`${BASE}/?quality=0.75`, { waitUntil: 'domcontentloaded' });
            await pinned.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await pinned.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await pinned.waitForTimeout(3000);
            const read = () => pinned.evaluate(() => {
                const canvas = document.getElementById('stage');
                return { quality: window.__vortex.scene.quality, ratio: canvas.width / canvas.clientWidth, css: canvas.clientWidth };
            });
            const first = await read();
            assertEqual(first.quality, 0.75, 'pinned quality');
            assert(Math.abs(first.ratio - 0.75) < 0.02, `canvas backing ratio ${first.ratio.toFixed(3)} is not 0.75`);
            await pinned.waitForTimeout(3000);
            assertEqual((await read()).quality, 0.75, 'quality after adaptation window');
            await pinned.close();
        });

        await check('without WebGL the page falls back to linked project cards', async () => {
            const bare = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            await bare.addInitScript(() => {
                const original = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
                    if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
                    return original.call(this, type, ...rest);
                };
            });
            const nogl = await bare.newPage();
            await nogl.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await nogl.waitForSelector('html.no-webgl', { timeout: 30000 });
            await nogl.waitForSelector('.fb-row a');
            assertEqual(await nogl.locator('.fb-row a').count(), TOTAL, 'fallback cards');
            assertEqual(await nogl.locator('.fallback-projects li').count(), TOTAL, 'fallback list');
            assert(await nogl.locator('#fallback').isVisible(), 'fallback visible');
            const hrefs = await nogl.locator('.fb-row a').evaluateAll(els => els.map(el => el.getAttribute('href')));
            for (const project of config.PROJECTS) assert(hrefs.includes(`/work/${project.id}/`), `fallback link ${project.id}`);
            const overflow = await nogl.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            assert(overflow <= 1, `fallback overflow ${overflow}px`);
            await bare.close();
        });

        await check('the main page exposes OG/Twitter metadata', async () => {
            const meta = await page.evaluate(() => ({
                og: document.querySelector('meta[property="og:image"]')?.content,
                twitter: document.querySelector('meta[name="twitter:card"]')?.content,
                canonical: document.querySelector('link[rel="canonical"]')?.href
            }));
            assert(meta.og.includes('/assets/meta/og.png'), 'og image');
            assertEqual(meta.twitter, 'summary_large_image', 'twitter card');
            assert(meta.canonical.endsWith('/'), 'canonical');
        });

        await page.close();
        await context.close();

        console.log('\nNo-JavaScript and static pages');
        const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
        const noJsPage = await noJs.newPage();

        await check('home page renders its no-JS project index', async () => {
            await noJsPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            assert(await noJsPage.locator('.nojs-page').isVisible(), 'no-JS page visible');
            assertEqual(await noJsPage.locator('.nojs-page .fallback-projects li').count(), config.PROJECTS.length, 'project count');
            assert(await noJsPage.locator('.nojs-page a[href="/resume/"]').isVisible(), 'resume link');
        });

        await check('work index is readable without JavaScript', async () => {
            await noJsPage.goto(`${BASE}/work/`, { waitUntil: 'domcontentloaded' });
            assert((await noJsPage.locator('h1').textContent()).includes('Security engineering'), 'work heading');
            assertEqual(await noJsPage.locator('.work-card').count(), config.PROJECTS.length, 'work cards');
        });

        await check('project case studies are readable without JavaScript', async () => {
            await noJsPage.goto(`${BASE}/work/redhands/`, { waitUntil: 'domcontentloaded' });
            assertEqual((await noJsPage.locator('h1').textContent()).trim(), 'RedHands', 'case study heading');
            assert(await noJsPage.locator('a[href*="github.com/yasindce1998/RedHands"]').count() > 0, 'source link');
            assert(await noJsPage.locator('.terminal-lines').isVisible(), 'terminal lines');
        });

        await check('resume is readable and print-optimised', async () => {
            await noJsPage.goto(`${BASE}/resume/`, { waitUntil: 'domcontentloaded' });
            assert((await noJsPage.locator('h1').textContent()).includes('Mohammed Yasin'), 'resume heading');
            assert(await noJsPage.locator('[data-print]').isVisible(), 'print button');
            for (const item of config.EXPERIENCE) {
                assert((await noJsPage.content()).includes(item.company), `resume company ${item.company}`);
            }
        });

        await check('static pages do not overflow at 320px', async () => {
            for (const route of ['/work/', '/work/redhands/', '/resume/', '/404.html']) {
                await noJsPage.setViewportSize({ width: 320, height: 700 });
                await noJsPage.goto(BASE + route, { waitUntil: 'domcontentloaded' });
                const overflow = await noJsPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
                assert(overflow <= 1, `${route} overflow ${overflow}px`);
            }
        });

        await noJs.close();
        await browser.close();

        const failures = results.filter(r => !r.ok);
        console.log(`\n${results.length - failures.length}/${results.length} checks passed`);
        if (failures.length) {
            console.error(`\n${failures.length} failed:`);
            for (const failure of failures) console.error(` - ${failure.name}: ${failure.error.stack || failure.error.message}`);
            process.exitCode = 1;
        }
    } catch (error) {
        console.error('\nSmoke suite crashed:', error);
        if (serverOutput) console.error(serverOutput);
        process.exitCode = 1;
    } finally {
        server.kill('SIGTERM');
    }
}

main();

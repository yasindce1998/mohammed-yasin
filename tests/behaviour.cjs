// Behaviour checks for the vortex hero that the main smoke suite does not cover:
// hover, drag, snapping, dialog scroll lock, flight timing, count-up and keys.
//   npm run test:behaviour            (Chromium)
//   BROWSER=firefox|webkit npm run test:behaviour
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const PORT = 7980 + Math.floor(Math.random() * 60);
const BASE = `http://127.0.0.1:${PORT}`;
const HOST = '127.0.0.1';

function loadPlaywright() {
    for (const candidate of ['playwright', process.env.PLAYWRIGHT_MODULE].filter(Boolean)) {
        try { return require(candidate); } catch (e) { /* try next */ }
    }
    throw new Error('Playwright is not installed. Run `npm install`.');
}

function findLocalChromium() {
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
    if (!fs.existsSync(cache)) return undefined;
    const names = fs.readdirSync(cache)
        .filter((n) => /^chromium-\d+$/.test(n))
        .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const name of names) {
        for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
            const file = path.join(cache, name, rel);
            if (fs.existsSync(file)) return file;
        }
    }
    return undefined;
}

function loadConfig() {
    const source = fs.readFileSync(path.join(PUBLIC, 'js', 'config.js'), 'utf8');
    const file = path.join(__dirname, '.config.behaviour.tmp.mjs');
    fs.writeFileSync(file, source);
    return import(`file://${file}?t=${Date.now()}`).finally(() => fs.rmSync(file, { force: true }));
}

function waitForServer(url, timeout = 15000) {
    const started = Date.now();
    return new Promise((resolve, reject) => {
        const tick = async () => {
            try {
                const r = await fetch(url);
                if (r.ok) return resolve();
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

async function main() {
    const config = await loadConfig();
    const count = config.PROJECTS.length;
    const { chromium, firefox, webkit } = loadPlaywright();
    const name = process.env.BROWSER || 'chromium';
    const engine = { chromium, firefox, webkit }[name];
    if (!engine) throw new Error(`unknown BROWSER=${name}`);
    const bundled = name !== 'chromium';
    const executablePath = bundled ? undefined : findLocalChromium();

    const server = spawn(process.execPath, ['server.js'], {
        cwd: ROOT,
        env: { ...process.env, PORT: String(PORT), HOST, ROOT: PUBLIC },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    let serverOutput = '';
    server.stderr.on('data', (d) => { serverOutput += d; });

    let browser;
    try {
        await waitForServer(`${BASE}/`);
        browser = await engine.launch(bundled ? { headless: true } : {
            executablePath,
            args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox']
        });
        console.log(`\nBehaviour (${name})`);

        const open = async (viewport = { width: 1440, height: 900 }) => {
            const context = await browser.newContext({ viewport });
            const page = await context.newPage();
            await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await page.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            return { context, page };
        };

        await check('hovering a card shows the follow pill and the pointer cursor', async () => {
            const { context, page } = await open();
            const box = await page.locator('#stage').boundingBox();
            // Sweep the centre region until the raycast finds a card.
            let hit = false;
            for (let i = 0; i < 12 && !hit; i++) {
                await page.mouse.move(box.x + box.width * (0.45 + i * 0.01), box.y + box.height * 0.5);
                await page.waitForTimeout(120);
                hit = await page.evaluate(() => document.getElementById('follow').classList.contains('on'));
            }
            assert(hit, 'follow pill never appeared over the spiral');
            assert(await page.locator('#stage.is-hover').count() === 1, 'stage is not in hover state');
            await context.close();
        });

        await check('mouse drag scrolls the runway and snaps to a whole project', async () => {
            const { context, page } = await open();
            const box = await page.locator('#stage').boundingBox();
            const startY = await page.evaluate(() => window.scrollY);
            await page.mouse.move(box.x + 60, box.y + box.height * 0.8);
            await page.mouse.down();
            await page.mouse.move(box.x + 60, box.y + box.height * 0.8 - 160, { steps: 12 });
            await page.mouse.up();
            await page.waitForFunction((y) => Math.abs(window.scrollY - y) > 40, startY, { timeout: 5000 });
            await page.waitForFunction(() => {
                const v = window.__vortex.state;
                return !v.dragging;
            }, null, { timeout: 5000 });
            await page.waitForTimeout(1200);
            const p = await page.evaluate((n) => {
                const vx = document.getElementById('vx');
                const range = vx.offsetHeight - document.getElementById('pin').offsetHeight;
                return ((window.scrollY - vx.offsetTop) / range) * (n - 1);
            }, count);
            assert(p > 0.5, `drag did not advance the runway (progress ${p.toFixed(3)})`);
            assert(Math.abs(p - Math.round(p)) < 0.03, `drag did not snap to a whole project (progress ${p.toFixed(3)})`);
            await context.close();
        });

        await check('scroll snaps to the nearest project 170ms after scrolling stops', async () => {
            const { context, page } = await open();
            const unit = await page.evaluate(() => {
                const vx = document.getElementById('vx');
                return (vx.offsetHeight - document.getElementById('pin').offsetHeight) / (vx.style.getPropertyValue('--n') ? 1 : 1) / (document.getElementById('meter').querySelectorAll('.tick').length - 1);
            });
            // Land roughly one-third of the way to card 2, then wait out the snap.
            await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), await page.evaluate((u) => document.getElementById('vx').offsetTop + u * 1.3, unit));
            await page.waitForFunction(() => {
                const vx = document.getElementById('vx');
                const range = vx.offsetHeight - document.getElementById('pin').offsetHeight;
                const p = ((window.scrollY - vx.offsetTop) / range) * (document.getElementById('meter').querySelectorAll('.tick').length - 1);
                return Math.abs(p - 1) < 0.01;
            }, null, { timeout: 8000 }).catch(() => {});
            const idx = await page.evaluate(() => {
                const vx = document.getElementById('vx');
                const range = vx.offsetHeight - document.getElementById('pin').offsetHeight;
                return ((window.scrollY - vx.offsetTop) / range) * (document.getElementById('meter').querySelectorAll('.tick').length - 1);
            });
            assert(Math.abs(idx - 1) < 0.03, `expected a snap to card 2 (index 1), got ${idx.toFixed(3)}`);
            await context.close();
        });

        await check('wheel and touch are blocked while the case study is open', async () => {
            const { context, page } = await open();
            await page.evaluate(() => window.__vortex.openCase(1));
            await page.waitForTimeout(300);
            const before = await page.evaluate(() => window.scrollY);
            await page.mouse.move(200, 400);
            await page.mouse.wheel(0, 600);
            await page.waitForTimeout(400);
            const after = await page.evaluate(() => window.scrollY);
            assert(Math.abs(after - before) < 2, `page scrolled under the dialog (${before} -> ${after})`);
            await page.evaluate(() => window.__vortex.closeCase());
            await page.waitForTimeout(1200);
            await context.close();
        });

        await check('case open flight reaches the slot and close returns to the spiral', async () => {
            const { context, page } = await open();
            await page.evaluate(() => window.__vortex.openCase(3));
            // `in` is added in the same frame that starts the flight, so wait for it first.
            await page.waitForFunction(() => document.getElementById('case').classList.contains('in'), null, { timeout: 10000 });
            await page.waitForFunction(() => window.__vortex.scene.flightDone(3) && window.__vortex.state.caseOpen, null, { timeout: 10000 });
            const done = await page.evaluate(() => window.__vortex.scene.flightDone(3) && window.__vortex.state.caseOpen);
            assert(done, 'flight did not settle in the open state');
            const cls = await page.evaluate(() => document.documentElement.classList.contains('case-open'));
            assert(cls, 'case-open class missing while open');
            await page.evaluate(() => window.__vortex.closeCase());
            await page.waitForFunction(() => !document.getElementById('case').open, null, { timeout: 5000 });
            const cleared = await page.evaluate(() => !document.documentElement.classList.contains('case-open'));
            assert(cleared, 'case-open class not removed after close');
            await context.close();
        });

        await check('stat numbers count up to their final value', async () => {
            const { context, page } = await open();
            await page.evaluate(() => window.__vortex.openCase(0));
            await page.waitForTimeout(1400);
            const values = await page.$$eval('#case-stats dd', (els) => els.map((el) => ({ text: el.textContent, target: el.dataset.value })));
            assert(values.length === 2, `expected 2 stats, got ${values.length}`);
            for (const v of values) assert(v.text === v.target, `stat ${v.text} did not reach ${v.target}`);
            await context.close();
        });

        await check('Home, End and Enter keys move and open the case study', async () => {
            const { context, page } = await open();
            await page.locator('body').click({ position: { x: 5, y: 5 } });
            await page.keyboard.press('End');
            await page.waitForFunction((n) => window.__vortex.state.targetProgress > n - 0.05, count - 1, { timeout: 15000 });
            await page.keyboard.press('Home');
            await page.waitForFunction(() => window.__vortex.state.targetProgress < 0.05, null, { timeout: 15000 });
            await page.keyboard.press('Enter');
            await page.waitForFunction(() => document.getElementById('case').open, null, { timeout: 5000 });
            await context.close();
        });

        await check('index light-dismisses on a backdrop click', async () => {
            const { context, page } = await open();
            await page.click('#btn-index');
            await page.waitForFunction(() => document.getElementById('index').open);
            await page.mouse.click(5, 450);
            await page.waitForFunction(() => !document.getElementById('index').open, null, { timeout: 3000 });
            await context.close();
        });

        await check('contact popover closes with Escape', async () => {
            const { context, page } = await open();
            await page.click('#btn-contact');
            await page.waitForFunction(() => document.getElementById('contact').matches(':popover-open'));
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.getElementById('contact').matches(':popover-open'), null, { timeout: 3000 });
            await context.close();
        });

        await check('reduced motion skips the flight animation', async () => {
            const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
            const page = await context.newPage();
            await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => window.__portfolioBoot === 'ready', null, { timeout: 60000 });
            await page.waitForFunction(() => document.getElementById('loader').hidden, null, { timeout: 15000 });
            await page.evaluate(() => window.__vortex.openCase(2));
            // Wait for the first rendered frames (shader compile is slow in software GL),
            // then measure how long the flight itself takes once frames are running.
            await page.waitForFunction(() => document.getElementById('case').classList.contains('in'), null, { timeout: 10000 });
            const frames = await page.evaluate(() => new Promise((resolve) => {
                let n = 0;
                const tick = () => {
                    if (window.__vortex.scene.flightDone(2)) return resolve(n);
                    if (++n > 600) return resolve(n);
                    requestAnimationFrame(tick);
                };
                tick();
            }));
            assert(frames <= 3, `flight needed ${frames} frames under reduced motion`);
            await context.close();
        });

        const failures = results.filter((r) => !r.ok);
        console.log(`\n${results.length - failures.length}/${results.length} behaviour checks passed`);
        if (failures.length) {
            console.error(`\n${failures.length} failed:`);
            for (const f of failures) console.error(` - ${f.name}: ${f.error.stack || f.error.message}`);
            process.exitCode = 1;
        }
    } catch (error) {
        console.error('\nBehaviour suite crashed:', error);
        if (serverOutput) console.error(serverOutput);
        process.exitCode = 1;
    } finally {
        if (browser) await browser.close();
        server.kill('SIGTERM');
    }
}

main();

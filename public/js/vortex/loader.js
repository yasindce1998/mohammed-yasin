// Opening counter: a hatched dome of slash characters fills from the bottom while
// the count climbs toward real boot milestones. The shutters part once the
// vortex is drawing.

const LINE = 1.12;
const SEEN_KEY = 'rw-intro';

// The full opening plays once per browser session; later loads get a short one.
function seenIntro() {
    try {
        return sessionStorage.getItem(SEEN_KEY) === '1';
    } catch (error) {
        return false;
    }
}

function markIntroSeen() {
    try {
        sessionStorage.setItem(SEEN_KEY, '1');
    } catch (error) {
        // storage unavailable: the full intro simply plays again next time
    }
}

const quick = seenIntro();
const MIN_MS = quick ? 300 : 1500;
const OPEN_DELAY_MS = quick ? 500 : 1400;

const loaderEl = document.getElementById('loader');
const artEl = document.getElementById('loader-art');
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const start = performance.now();
let milestone = 0;
let ready = false;
let shown = 0;
let raf = 0;
let opened = false;
let last = start;
let cols = 40;
let rows = 11;

// Deterministic per-cell noise, so the hatching doesn't shimmer between frames.
function noise(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
}

// Advance of one monospace glyph in px at the given size. Measured at the real size,
// since small sizes can round the advance to whole pixels.
function glyphWidth(fontSize) {
    const probe = document.createElement('span');
    probe.className = 'loader-art';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;max-width:none;font-size:${fontSize}px;`;
    probe.textContent = 'M'.repeat(40);
    loaderEl.appendChild(probe);
    const width = probe.getBoundingClientRect().width / 40;
    probe.remove();
    return width > 0 ? width : fontSize * 0.6;
}

// Fit the dome to the viewport: ~66% of the width on desktop, ~90% on phones.
function layout() {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const fontSize = Math.max(9, Math.min(18, Math.round(vw / (vw < 1100 ? 64 : 85))));
    const lineHeight = fontSize * LINE;
    const glyph = glyphWidth(fontSize);
    const share = vw < 700 ? 0.9 : vw < 1100 ? 0.8 : 0.66;
    cols = Math.max(24, Math.floor((vw * share) / glyph));
    if (cols % 2 === 0) cols -= 1;
    rows = Math.round((cols * glyph * 0.55) / lineHeight);
    rows = Math.max(6, Math.min(rows, Math.floor((vh * 0.7) / lineHeight)));
    artEl.style.setProperty('--loader-fs', `${fontSize}px`);
}

function art(percent) {
    const COLS = cols;
    const ROWS = rows;
    const HALF = (COLS - 1) / 2;
    const edge = (1 - percent / 100) * ROWS;
    const cx = (COLS - 1) / 2;
    const label = `/${String(Math.round(percent)).padStart(2, '0')}`;
    const from = Math.round(cx - label.length / 2);
    const lines = [];
    for (let y = 0; y < ROWS; y++) {
        const v = (y + 0.5) / ROWS;
        const half = HALF * Math.sqrt(1 - Math.pow(1 - v, 2));
        const lit = y + 0.5 >= edge;
        let row = '';
        for (let x = 0; x < COLS; x++) {
            const inside = Math.abs(x - cx) <= half;
            row += lit && inside && noise(x, y) < 0.6 + 0.4 * v ? '/' : ' ';
        }
        if (y === ROWS - 1) row = row.slice(0, from) + label + row.slice(from + label.length);
        lines.push(row);
    }
    return lines.join('\n');
}

function frame(now) {
    const elapsed = now - start;
    const floor = reducedQuery.matches ? 0 : (elapsed / MIN_MS) * 99;
    const target = ready ? 100 : Math.min(99, Math.max(milestone, floor));
    const dt = Math.min(250, now - last);
    last = now;
    shown += (target - shown) * (1 - Math.exp(-dt / (quick ? 50 : 108)));
    if (ready && (quick || target - shown < 0.5)) shown = 100;
    artEl.textContent = art(shown);
    if (ready && shown >= 100 && elapsed >= MIN_MS) return open();
    raf = requestAnimationFrame(frame);
}

function open() {
    if (opened) return;
    opened = true;
    markIntroSeen();
    loaderEl.classList.add('is-open');
    window.dispatchEvent(new CustomEvent('portfolio:loader-open'));
    const done = () => { loaderEl.hidden = true; };
    if (reducedQuery.matches) return done();
    setTimeout(done, OPEN_DELAY_MS);
}

export const loader = {
    step(percent) {
        milestone = Math.max(milestone, Math.min(99, percent));
    },
    ready() {
        ready = true;
    }
};

export function initLoader() {
    if (!loaderEl) return;
    if (quick) loaderEl.classList.add('is-quick');
    layout();
    window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(layout);
    }
    raf = requestAnimationFrame(frame);
    const finish = () => { ready = true; };
    window.addEventListener('portfolio:boot-ready', finish);
    window.addEventListener('portfolio:boot-settled', finish);
    window.addEventListener('portfolio:boot-timeout', finish);
}

// Opening counter. The count climbs toward real boot milestones with a minimum
// duration, then the two shutters part to reveal the stage.

const MIN_MS = 1500;
const OPEN_DELAY_MS = 1400;

const loaderEl = document.getElementById('loader');
const numEl = document.getElementById('loader-num');
const barEl = document.getElementById('loader-bar');
const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const start = performance.now();
let milestone = 0;
let ready = false;
let shown = 0;
let raf = 0;
let opened = false;

function paint() {
    numEl.textContent = String(Math.round(shown)).padStart(3, '0');
    barEl.style.transform = `scaleX(${(shown / 100).toFixed(4)})`;
}

function frame(now) {
    const elapsed = now - start;
    const floor = reducedQuery.matches ? 0 : (elapsed / MIN_MS) * 99;
    const target = ready ? 100 : Math.min(99, Math.max(milestone, floor));
    shown += (target - shown) * 0.14;
    if (ready && target - shown < 0.5) shown = 100;
    paint();
    if (ready && shown >= 100 && elapsed >= MIN_MS) return open();
    raf = requestAnimationFrame(frame);
}

function open() {
    if (opened) return;
    opened = true;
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
    raf = requestAnimationFrame(frame);
    const finish = () => { ready = true; };
    window.addEventListener('portfolio:boot-ready', finish);
    window.addEventListener('portfolio:boot-settled', finish);
    window.addEventListener('portfolio:boot-timeout', finish);
}

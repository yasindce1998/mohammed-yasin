import { CARDS, COUNT, OWNER } from './data.js';
import { state, clamp, reducedQuery } from './state.js';
import { els, buildMeter, setTagline, buildIndex, setCaption, setMeterFill, fillCase, countUp } from './ui.js';
import { drawCard } from './art.js';
import { track } from '../analytics.js';
import { sfx, initSound } from './sound.js';
import { loader, initLoader } from './loader.js';
import { initHints } from './hints.js';

const root = document.documentElement;
const RUNWAY = 0.46;
const SNAP_MS = 170;

function announce(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
}

function showFallback(reason) {
    root.classList.add('no-webgl');
    const host = document.querySelector('#fallback .fallback-inner');
    if (host && !host.querySelector('.fb-row')) {
        const row = document.createElement('div');
        row.className = 'fb-row';
        row.setAttribute('role', 'list');
        for (const card of CARDS) {
            const a = document.createElement('a');
            a.href = card.href;
            a.setAttribute('role', 'listitem');
            a.setAttribute('aria-label', `${card.title}: ${card.tagline}`);
            const canvas = document.createElement('canvas');
            drawCard(canvas, card);
            canvas.setAttribute('aria-hidden', 'true');
            a.appendChild(canvas);
            row.appendChild(a);
        }
        const list = host.querySelector('.fallback-projects');
        host.insertBefore(row, list);
    }
    announce('portfolio:boot-settled', { reason });
}

function webglAvailable() {
    try {
        const probe = document.createElement('canvas');
        return !!(probe.getContext('webgl2') || probe.getContext('webgl'));
    } catch (e) {
        return false;
    }
}

async function waitForFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const loads = Promise.all([
        document.fonts.load('850 100px "Anybody"'),
        document.fonts.load('700 15px "Space Mono"')
    ]).catch(() => {});
    await Promise.race([loads, new Promise((r) => setTimeout(r, 1800))]);
}

async function boot() {
    initSound();
    initLoader();
    if (!webglAvailable()) return showFallback('no webgl');

    loader.step(10);
    await waitForFonts();
    loader.step(30);
    const { createScene } = await import('./scene.js');
    loader.step(70);
    let scene;
    try {
        scene = createScene(els.stage, CARDS);
    } catch (error) {
        return showFallback(error.message);
    }
    loader.step(90);

    // ---------- theme ----------
    function applyTheme(theme, persist) {
        state.theme = theme;
        root.dataset.theme = theme;
        els.theme.setAttribute('aria-pressed', String(theme === 'light'));
        els.theme.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f5f3f2' : '#0d0809');
        scene.setTheme(theme);
        setCaption(state.active, false);
        scene.setAccent(theme === 'light' ? CARDS[state.active].color : CARDS[state.active].accent);
        if (persist) {
            try { localStorage.setItem('rw-theme', theme); } catch (e) { /* storage can be blocked */ }
        }
    }
    els.theme.addEventListener('click', () => applyTheme(state.theme === 'light' ? 'dark' : 'light', true));

    const paintSound = () => {
        els.sound.setAttribute('aria-pressed', String(sfx.enabled));
        const label = sfx.enabled ? 'Mute sound effects' : 'Turn on sound effects';
        els.sound.setAttribute('aria-label', label);
        els.sound.title = label;
    };
    paintSound();
    els.sound.addEventListener('click', () => {
        sfx.setEnabled(!sfx.enabled);
        paintSound();
    });

    // ---------- scroll model ----------
    const range = () => Math.max(1, els.vx.offsetHeight - els.pin.offsetHeight);
    const unit = () => range() / (COUNT - 1);
    const readProgress = () => clamp(((window.scrollY - els.vx.offsetTop) / range()) * (COUNT - 1), 0, COUNT - 1);

    let snapTimer = 0;
    let programmatic = false;
    let programmaticTimer = 0;

    let destination = -1;
    let destinationUntil = 0;

    function goTo(i, instant) {
        const index = clamp(i, 0, COUNT - 1);
        destination = index;
        destinationUntil = performance.now() + 4000;
        programmatic = true;
        clearTimeout(programmaticTimer);
        window.scrollTo({ top: els.vx.offsetTop + index * unit(), behavior: instant || state.reduced ? 'auto' : 'smooth' });
        programmaticTimer = setTimeout(() => { programmatic = false; }, 900);
    }

    function snap() {
        if (state.dragging || state.touching || state.caseOpen || state.indexOpen) return;
        const p = readProgress();
        // A stalled frame must not turn a long smooth scroll into a snap to the card it is passing.
        const heading = destination >= 0 && performance.now() < destinationUntil;
        const target = heading ? destination : Math.round(p);
        if (Math.abs(p - target) > 0.004) goTo(target);
        else destination = -1;
    }

    function onScroll() {
        state.targetProgress = readProgress();
        clearTimeout(snapTimer);
        snapTimer = setTimeout(snap, SNAP_MS);
    }
    window.addEventListener('scroll', onScroll, { passive: true });

    // Wheel and touch must not move the runway while a dialog is up.
    const blocked = (event) => {
        if (!state.caseOpen && !state.indexOpen) return;
        if (event.target.closest && event.target.closest('.case-panel, .index-list')) return;
        event.preventDefault();
    };
    window.addEventListener('wheel', blocked, { passive: false });
    window.addEventListener('wheel', () => { destination = -1; }, { passive: true });
    window.addEventListener('touchmove', blocked, { passive: false });
    window.addEventListener('touchstart', () => { state.touching = true; destination = -1; }, { passive: true });
    const touchEnd = () => { state.touching = false; clearTimeout(snapTimer); snapTimer = setTimeout(snap, SNAP_MS); };
    window.addEventListener('touchend', touchEnd, { passive: true });
    window.addEventListener('touchcancel', touchEnd, { passive: true });

    // ---------- pointer: hover, drag-to-scroll, click ----------
    const stage = els.stage;
    let drag = null;
    let moved = false;
    let hover = -1;

    function setHover(i, x, y) {
        if (i !== hover) {
            hover = i;
            scene.setHover(i);
            stage.classList.toggle('is-hover', i >= 0);
            els.follow.classList.toggle('on', i >= 0);
        }
        if (i >= 0) els.follow.style.transform = `translate(${x + 16}px, ${y + 18}px)`;
    }

    stage.addEventListener('pointermove', (event) => {
        const rect = stage.getBoundingClientRect();
        scene.setPointer(((event.clientX - rect.left) / rect.width) * 2 - 1, -(((event.clientY - rect.top) / rect.height) * 2 - 1));
        if (drag) {
            const dy = event.clientY - drag.y;
            const dx = event.clientX - drag.x;
            if (Math.abs(dy) + Math.abs(dx) > 5) moved = true;
            if (moved) {
                state.dragging = true;
                stage.classList.add('is-drag');
                window.scrollTo(0, drag.scroll - (dy + dx * 0.6) * 1.3);
                setHover(-1);
            }
            return;
        }
        if (event.pointerType === 'mouse' && !state.caseOpen && !state.indexOpen) {
            setHover(scene.pick(event.clientX, event.clientY, rect), event.clientX, event.clientY);
        }
    });

    stage.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        destination = -1;
        drag = { x: event.clientX, y: event.clientY, scroll: window.scrollY };
        moved = false;
        stage.setPointerCapture(event.pointerId);
    });

    const endDrag = (event) => {
        if (!drag) return;
        const wasMoved = moved;
        drag = null;
        state.dragging = false;
        stage.classList.remove('is-drag');
        if (wasMoved) {
            clearTimeout(snapTimer);
            snapTimer = setTimeout(snap, SNAP_MS);
        } else if (event.type === 'pointerup') {
            const hit = scene.pick(event.clientX, event.clientY, stage.getBoundingClientRect());
            if (hit >= 0) openCase(hit);
        }
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerleave', () => { if (!drag) setHover(-1); });

    // Touch taps: native scrolling owns the gesture, so open on a clean tap.
    let tap = null;
    stage.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse') return;
        tap = { x: event.clientX, y: event.clientY, t: performance.now() };
    });
    stage.addEventListener('pointerup', (event) => {
        if (event.pointerType === 'mouse' || !tap) return;
        const close = Math.abs(event.clientX - tap.x) + Math.abs(event.clientY - tap.y) < 10 && performance.now() - tap.t < 450;
        tap = null;
        if (!close) return;
        const hit = scene.pick(event.clientX, event.clientY, stage.getBoundingClientRect());
        if (hit >= 0) openCase(hit);
    });

    // ---------- keyboard ----------
    window.addEventListener('keydown', (event) => {
        if (state.caseOpen || state.indexOpen || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
        if (document.querySelector('#contact:popover-open')) return;
        const tag = event.target.tagName;
        const interactive = tag === 'BUTTON' || tag === 'A' || tag === 'INPUT';
        const cur = Math.round(readProgress());
        let next = null;
        switch (event.key) {
            case 'ArrowDown': case 'ArrowRight': case 'PageDown': next = cur + 1; break;
            case 'ArrowUp': case 'ArrowLeft': case 'PageUp': next = cur - 1; break;
            case ' ': if (!interactive) next = event.shiftKey ? cur - 1 : cur + 1; break;
            case 'Home': next = 0; break;
            case 'End': next = COUNT - 1; break;
            case 'Enter': if (!interactive) { event.preventDefault(); openCase(state.active); } return;
            default: return;
        }
        if (next === null) return;
        event.preventDefault();
        goTo(next);
    });

    setTagline();
    buildMeter((i) => goTo(i));
    buildIndex((i) => {
        els.indexDlg.close();
        goTo(i);
    });
    initHints({ meter: els.meter, sound: els.sound, cards: CARDS, state });

    // ---------- case study flight ----------
    let closing = false;
    let lastFocus = null;

    function measureSlot() {
        scene.setSlot(els.caseSlot.getBoundingClientRect());
    }

    function openCase(index) {
        if (state.caseOpen || closing || state.indexOpen) return;
        lastFocus = document.activeElement;
        setHover(-1);
        fillCase(index);
        state.caseIndex = index;
        state.caseOpen = true;
        root.classList.add('case-open');
        els.caseDlg.showModal();
        els.caseDlg.classList.remove('in');
        measureSlot();
        requestAnimationFrame(() => {
            measureSlot();
            scene.fly(index, true);
            els.caseDlg.classList.add('in');
            countUp();
        });
        sfx.play('open');
        const card = CARDS[index];
        document.title = `${card.title} — Mohammed Yasin`;
        track('project:open', { id: card.id });
        document.getElementById('case-close').focus({ preventScroll: true });
    }

    function closeCase() {
        if (!state.caseOpen || closing) return;
        closing = true;
        const index = state.caseIndex;
        sfx.play('close');
        state.caseOpen = false;
        root.classList.remove('case-open');
        els.caseDlg.classList.remove('in');
        scene.fly(index, false);
        track('project:close', { id: CARDS[index].id });
        const finish = () => {
            if (!scene.flightDone(index)) return requestAnimationFrame(finish);
            els.caseDlg.close();
            state.caseIndex = -1;
            closing = false;
            document.title = baseTitle;
            if (lastFocus && lastFocus.isConnected && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
        };
        requestAnimationFrame(finish);
    }

    const baseTitle = document.title;
    document.getElementById('case-close').addEventListener('click', closeCase);
    els.caseSlot.addEventListener('click', closeCase);
    els.caseDlg.addEventListener('cancel', (event) => { event.preventDefault(); closeCase(); });
    els.open.addEventListener('click', () => openCase(state.active));

    // ---------- index ----------
    els.indexBtn.addEventListener('click', () => {
        if (state.caseOpen) return;
        els.indexDlg.showModal();
        state.indexOpen = true;
        track('index:open');
    });
    document.getElementById('index-close').addEventListener('click', () => els.indexDlg.close());
    els.indexDlg.addEventListener('close', () => { state.indexOpen = false; });
    // The dialog fills the viewport, so ::backdrop is never the click target;
    // a click on the dialog itself (outside the list column) is a light-dismiss.
    els.indexDlg.addEventListener('click', (event) => { if (event.target === els.indexDlg) els.indexDlg.close(); });

    // ---------- contact ----------
    const contact = document.getElementById('contact');
    document.getElementById('contact-mail').href = `mailto:${OWNER.email}`;
    contact.addEventListener('toggle', (event) => { if (event.newState === 'open') track('contact:open'); });

    // ---------- resize + loop ----------
    const fit = () => {
        const rect = els.pin.getBoundingClientRect();
        scene.resize(rect.width, rect.height);
        if (state.caseOpen) measureSlot();
        state.targetProgress = readProgress();
    };
    new ResizeObserver(fit).observe(els.pin);
    window.addEventListener('resize', fit);
    reducedQuery.addEventListener('change', fit);

    applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark', false);
    fit();
    setCaption(0, false);
    setMeterFill(0);

    // Deep link: /#/neurontrace opens that case study.
    const deep = /^#\/([a-z0-9-]+)$/.exec(location.hash);
    if (deep) {
        const idx = CARDS.findIndex((c) => c.id === deep[1]);
        if (idx >= 0) {
            goTo(idx, true);
            state.targetProgress = idx;
            setTimeout(() => openCase(idx), 60);
        }
    } else if (readProgress() > 0.01) {
        state.targetProgress = readProgress();
    }

    let last = performance.now();
    let hidden = false;
    document.addEventListener('visibilitychange', () => { hidden = document.hidden; last = performance.now(); });

    function frame(now) {
        requestAnimationFrame(frame);
        if (hidden) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        scene.update(dt);
        const p = scene.progress;
        const index = clamp(Math.round(p), 0, COUNT - 1);
        setMeterFill(p);
        if (index !== state.active && !state.caseOpen) {
            state.active = index;
            sfx.play('tick');
            setCaption(index, true);
            scene.setAccent(state.theme === 'light' ? CARDS[index].color : CARDS[index].accent);
        }
    }
    requestAnimationFrame(frame);

    loader.ready();
    window.__portfolioBoot = 'ready';
    root.dataset.boot = 'ready';
    announce('portfolio:boot-ready');
    window.addEventListener('portfolio:loader-open', () => sfx.play('intro'), { once: true });
    window.__vortex = { scene, goTo, openCase, closeCase, state };
}

boot().catch((error) => {
    console.error(error);
    announce('portfolio:boot-error', { message: error && error.message });
    showFallback(error && error.message);
});

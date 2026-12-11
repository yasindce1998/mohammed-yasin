import { CARDS, COUNT, pad2 } from './data.js';
import { state, clamp } from './state.js';

const $ = (id) => document.getElementById(id);

export const els = {
    root: document.documentElement,
    vx: $('vx'),
    pin: $('pin'),
    stage: $('stage'),
    caption: $('caption'),
    tens: $('roll-tens').firstElementChild,
    ones: $('roll-ones').firstElementChild,
    total: $('counter-total'),
    meta: $('cap-meta'),
    brand: $('cap-brand'),
    title: $('cap-title'),
    open: $('cap-open'),
    meter: $('meter'),
    fill: $('meter-fill'),
    follow: $('follow'),
    status: $('sr-status'),
    theme: $('btn-theme'),
    sound: $('btn-sound'),
    indexBtn: $('btn-index'),
    caseDlg: $('case'),
    caseSlot: $('case-slot'),
    indexDlg: $('index'),
    indexList: $('index-list')
};

export function buildMeter(onPick) {
    els.vx.style.setProperty('--n', COUNT);
    els.total.textContent = `/ ${pad2(COUNT)}`;
    CARDS.forEach((card, i) => {
        const tick = document.createElement('button');
        tick.type = 'button';
        tick.className = 'tick';
        tick.style.top = `${(i / (COUNT - 1)) * 100}%`;
        tick.setAttribute('aria-label', `Go to ${card.title}, project ${i + 1} of ${COUNT}`);
        tick.addEventListener('click', () => onPick(i));
        els.meter.appendChild(tick);
    });
}

export function buildIndex(onPick) {
    CARDS.forEach((card, i) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'index-item';
        btn.dataset.index = i;
        const num = document.createElement('span');
        num.className = 'index-num';
        num.textContent = pad2(i + 1);
        const name = document.createElement('span');
        name.className = 'index-name';
        name.textContent = card.title;
        const sub = document.createElement('small');
        sub.textContent = card.tagline;
        name.appendChild(sub);
        const role = document.createElement('span');
        role.className = 'index-role';
        role.textContent = `${card.category} · ${card.year}`;
        btn.append(num, name, role);
        btn.addEventListener('click', () => onPick(i));
        li.appendChild(btn);
        els.indexList.appendChild(li);
    });
}

function line(text) {
    const span = document.createElement('span');
    span.style.display = 'block';
    span.textContent = text;
    return span;
}

export function setCaption(index, animate) {
    const card = CARDS[index];
    const n = index + 1;
    els.tens.style.setProperty('--d', Math.floor(n / 10));
    els.ones.style.setProperty('--d', n % 10);
    els.meta.replaceChildren(line(`${card.category} · ${card.focus} · ${card.year}`), line(card.tags.slice(0, 4).join(' / ')));
    els.brand.textContent = card.title;
    els.title.replaceChildren(...card.lines.map((t) => {
        const span = document.createElement('span');
        span.textContent = t;
        return span;
    }));
    els.open.setAttribute('aria-label', `Open case study: ${card.title}`);
    els.status.textContent = `${n} of ${COUNT}: ${card.title}. ${card.tagline}`;

    const root = els.root.style;
    root.setProperty('--accent', state.theme === 'light' ? card.color : card.accent);
    root.setProperty('--solid', card.color);
    root.setProperty('--accent-ink', card.ink);
    root.setProperty('--card-accent', card.accent);
    root.setProperty('--card-color', card.color);

    els.meter.querySelectorAll('.tick').forEach((tick, i) => {
        if (i === index) tick.setAttribute('aria-current', 'true'); else tick.removeAttribute('aria-current');
    });
    els.indexList.querySelectorAll('.index-item').forEach((item, i) => {
        if (i === index) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current');
    });

    if (animate && !state.reduced) {
        els.caption.classList.remove('swap');
        void els.caption.offsetWidth;
        els.caption.classList.add('swap');
    }
}

export function setMeterFill(progress) {
    els.fill.style.setProperty('--fill', clamp(progress / (COUNT - 1), 0, 1).toFixed(4));
}

export function fillCase(index) {
    const card = CARDS[index];
    $('case-meta').textContent = `${pad2(index + 1)} // ${card.category} · ${card.year} · ${card.status}`;
    $('case-title').textContent = card.title;
    $('case-tag').textContent = card.tagline;
    $('case-desc').textContent = card.description;
    $('case-full').href = card.href;
    $('case-source').href = card.url;
    $('case-source').setAttribute('aria-label', `${card.title} source code on GitHub (opens in a new tab)`);
    const tags = $('case-tags');
    tags.replaceChildren(...card.tags.map((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        return li;
    }));
    const stats = $('case-stats');
    stats.replaceChildren(...card.stats.map((s) => {
        const box = document.createElement('div');
        const dt = document.createElement('dt');
        dt.textContent = s.label;
        const dd = document.createElement('dd');
        dd.textContent = s.value;
        dd.dataset.value = s.value;
        box.append(dt, dd);
        return box;
    }));
}

export function countUp(duration = 900) {
    const nodes = [...$('case-stats').querySelectorAll('dd')];
    nodes.forEach((dd) => {
        const target = Number(dd.dataset.value);
        if (!Number.isFinite(target)) return;
        if (state.reduced) { dd.textContent = String(target); return; }
        const start = performance.now();
        dd.textContent = '0';
        const tick = (now) => {
            const t = clamp((now - start) / duration, 0, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            dd.textContent = String(Math.round(target * eased));
            if (t < 1 && state.caseOpen) requestAnimationFrame(tick);
            else dd.textContent = String(target);
        };
        requestAnimationFrame(tick);
    });
}

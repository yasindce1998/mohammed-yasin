// Theme toggle for the static pages. theme-init.js has already applied the
// saved choice before first paint; this only reveals and wires the button,
// sharing the 'rw-theme' key with the interactive homepage.
(function () {
    var root = document.documentElement;
    var button = document.getElementById('btn-theme');
    if (!button) return;
    var meta = document.querySelector('meta[name="theme-color"]');

    function apply(theme, persist) {
        root.dataset.theme = theme;
        var light = theme === 'light';
        button.setAttribute('aria-pressed', light ? 'true' : 'false');
        button.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
        if (meta) meta.setAttribute('content', light ? '#f5f3f2' : '#0d0809');
        if (persist) {
            try { localStorage.setItem('rw-theme', theme); } catch (e) { /* storage can be blocked */ }
        }
    }

    apply(root.dataset.theme === 'light' ? 'light' : 'dark', false);
    button.hidden = false;
    button.addEventListener('click', function () {
        apply(root.dataset.theme === 'light' ? 'dark' : 'light', true);
    });
})();

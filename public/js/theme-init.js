// Runs before first paint so the saved theme never flashes. Classic script:
// the CSP allows same-origin scripts but no inline ones.
(function () {
    var theme = 'dark';
    try {
        var saved = localStorage.getItem('rw-theme');
        if (saved === 'light' || saved === 'dark') theme = saved;
    } catch (e) { /* storage can be blocked */ }
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f5f3f2' : '#0d0809');
})();

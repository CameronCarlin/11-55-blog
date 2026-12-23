// Stamp reactions. Same storage as before the redesign: one JSON map per page
// under localStorage key "stamps:<path>", plus shared counts via /api/stamps
// (Cloudflare Pages Function + KV). Falls back to localStorage-only when the
// API is unavailable.
//
// DOM hooks the redesign CSS expects: aria-pressed="true"/"false" on each
// .stamp button, and the class "just" added on click only so the press
// animation does not replay on page load.
(function () {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.stamp[data-stamp]'));
    if (!buttons.length) return;

    var key = 'stamps:' + location.pathname;
    var memory = {};
    try { memory = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { memory = {}; }

    function save() {
        try { localStorage.setItem(key, JSON.stringify(memory)); } catch (e) { /* private mode */ }
    }

    buttons.forEach(function (btn) {
        var name = btn.getAttribute('data-stamp');
        var on = !!memory[name];
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.addEventListener('click', function () {
            var now = btn.getAttribute('aria-pressed') !== 'true';
            btn.setAttribute('aria-pressed', now ? 'true' : 'false');
            btn.classList.toggle('just', now);
            memory[name] = now;
            if (!now) delete memory[name];
            save();
            if (now) {
                fetch('/api/stamps', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ key: location.pathname, stamp: name })
                }).catch(function () { /* offline or no KV binding: local state stands */ });
            }
        });
    });
})();

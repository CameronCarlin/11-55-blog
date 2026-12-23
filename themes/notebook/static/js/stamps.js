// Stamp reactions. Shared counts via /api/stamps (Cloudflare Pages Function + KV),
// falling back to per-device localStorage when the API is unavailable.
(function () {
    var root = document.querySelector('.stamps');
    if (!root) return;

    var key = root.getAttribute('data-stamp-key') || location.pathname;
    var buttons = Array.prototype.slice.call(root.querySelectorAll('.stamp'));
    var storageKey = 'stamps:' + key;
    var memory = {};
    try { memory = JSON.parse(localStorage.getItem(storageKey) || '{}'); } catch (e) { memory = {}; }

    function render(counts) {
        buttons.forEach(function (btn) {
            var name = btn.getAttribute('data-stamp');
            var count = (counts && counts[name]) || 0;
            btn.querySelector('.stamp-count').textContent = count;
            btn.disabled = !!memory[name];
            btn.classList.toggle('stamped', !!memory[name]);
        });
    }

    function saveLocal(counts) {
        try { localStorage.setItem(storageKey, JSON.stringify(counts)); } catch (e) { /* private mode */ }
    }

    function localCounts() {
        var counts = {};
        buttons.forEach(function (btn) {
            counts[btn.getAttribute('data-stamp')] = memory[btn.getAttribute('data-stamp')] ? 1 : 0;
        });
        return counts;
    }

    function stamp(name, btn) {
        if (memory[name]) return;
        memory[name] = true;

        // Optimistic: assume it worked, correct on response.
        var counts = {};
        buttons.forEach(function (b) {
            var n = b.getAttribute('data-stamp');
            counts[n] = (parseInt(b.querySelector('.stamp-count').textContent, 10) || 0) + (n === name ? 1 : 0);
        });
        render(counts);
        saveLocal(counts);

        fetch('/api/stamps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: key, stamp: name })
        })
            .then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
            .then(function (data) { if (data && data.counts) render(data.counts); })
            .catch(function () { /* offline or no KV binding: local state stands */ });
    }

    buttons.forEach(function (btn) {
        btn.addEventListener('click', function () { stamp(btn.getAttribute('data-stamp'), btn); });
    });

    fetch('/api/stamps?key=' + encodeURIComponent(key))
        .then(function (res) { return res.ok ? res.json() : Promise.reject(res.status); })
        .then(function (data) {
            var counts = data && data.counts ? data.counts : {};
            // Merge: a locally stamped device shows at least its own stamp.
            buttons.forEach(function (b) {
                var n = b.getAttribute('data-stamp');
                if (memory[n] && !counts[n]) counts[n] = 1;
            });
            render(counts);
        })
        .catch(function () { render(localCounts()); });
})();

/* Visitor counter shown in the footer of index.html and decision-hub.html.
 *
 * GitHub Pages has no server of its own, so the number is kept by Abacus,
 * a free open-source counting service (https://abacus.jasoncameron.dev).
 * No account, no cookies and no personal data: only one integer is stored.
 *
 * Rules
 *   - A browser is counted once a day, whichever page it opens first.
 *   - Only the published site counts. A local preview shows the number but does not raise it.
 *   - If the service cannot be reached, the footer line stays hidden.
 */
(function () {
    'use strict';

    var API = 'https://abacus.jasoncameron.dev/';
    var COUNTER = '/sametmemis.com/visitors';
    var LIVE_HOSTS = ['sametmemis.com', 'www.sametmemis.com', 'sametmemis.github.io'];
    var STORE_KEY = 'sm-last-counted-day';

    function today() {
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    function lastCounted() {
        try { return localStorage.getItem(STORE_KEY); } catch (e) { return null; }
    }
    function remember(day) {
        try { localStorage.setItem(STORE_KEY, day); } catch (e) { /* private mode */ }
    }
    function call(action) {
        return fetch(API + action + COUNTER, { cache: 'no-store' }).then(function (r) {
            if (!r.ok) throw new Error('counter answered ' + r.status);
            return r.json();
        });
    }
    function show(data) {
        var box = document.getElementById('visit-counter');
        var num = document.getElementById('visit-count');
        if (!box || !num || typeof data.value !== 'number') return;
        num.textContent = data.value.toLocaleString('en-US');
        box.hidden = false;
    }

    var live = LIVE_HOSTS.indexOf(location.hostname) !== -1 && !navigator.webdriver;
    var day = today();
    var count = live && lastCounted() !== day;

    call(count ? 'hit' : 'get').then(function (data) {
        if (count) remember(day);
        show(data);
    }).catch(function () { /* leave the line hidden */ });
})();

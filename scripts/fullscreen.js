/* Module: FULLSCREEN
 *
 * Thin wrapper around the Fullscreen API.
 *
 *   - Works in desktop Chrome/Edge/Firefox/Safari (requires a user gesture).
 *   - Works in Chrome/Firefox on Android, and on iPad (Safari 16.4+).
 *   - Safari on iPhone does NOT expose fullscreen for DOM elements; there we
 *     keep the button visible and explain the "Add to Home Screen" fallback.
 *
 * The game stage is CSS-scaled from its design size, so every fullscreen
 * transition also asks STAGE to re-measure the viewport.
 */

var FULLSCREEN = (function () {
    var my = {};

    var docEl = document.documentElement;
    var requestFn = docEl.requestFullscreen ||
                    docEl.webkitRequestFullscreen ||
                    docEl.mozRequestFullScreen ||
                    docEl.msRequestFullscreen;
    var exitFn = document.exitFullscreen ||
                 document.webkitExitFullscreen ||
                 document.mozCancelFullScreen ||
                 document.msExitFullscreen;

    var button = null;
    var enterIcon = null;
    var exitIcon = null;
    var toastEl = null;
    var toastTimer = null;

    my.supported = !!requestFn;

    my.isActive = function () {
        return !!(document.fullscreenElement ||
                  document.webkitFullscreenElement ||
                  document.mozFullScreenElement ||
                  document.msFullscreenElement);
    };

    /* Phones are the only devices where forcing landscape is helpful; on a
       desktop or tablet it would be surprising. */
    function isPhone() {
        if (!window.matchMedia) { return false; }
        var coarse = window.matchMedia('(pointer: coarse)').matches;
        var w = window.screen && window.screen.width ? window.screen.width : window.innerWidth;
        var h = window.screen && window.screen.height ? window.screen.height : window.innerHeight;
        return coarse && Math.min(w, h) < 600;
    }

    function lockLandscape() {
        if (!isPhone() || !screen.orientation || !screen.orientation.lock) { return; }
        try {
            var p = screen.orientation.lock('landscape');
            if (p && typeof p.catch === 'function') { p.catch(function () {}); }
        }
        catch (e) { /* orientation lock is a progressive enhancement */ }
    }

    function unlockOrientation() {
        if (!screen.orientation || !screen.orientation.unlock) { return; }
        try { screen.orientation.unlock(); } catch (e) { /* ignore */ }
    }

    my.toast = function (message, duration) {
        if (!toastEl) { toastEl = document.getElementById('fs-toast'); }
        if (!toastEl) { return; }

        toastEl.textContent = message;
        toastEl.classList.add('is-visible');

        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toastEl.classList.remove('is-visible');
        }, duration || 4500);
    };

    function setHidden(el, hidden) {
        if (!el) { return; }
        if (hidden) { el.setAttribute('hidden', ''); }
        else { el.removeAttribute('hidden'); }
    }

    function syncButton() {
        if (!button) { return; }

        var active = my.isActive();
        button.classList.toggle('is-fullscreen', active);
        setHidden(enterIcon, active);
        setHidden(exitIcon, !active);
        button.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
        button.setAttribute('title', active ? 'Exit fullscreen' : 'Toggle fullscreen');
    }

    function refreshStage() {
        if (!window.STAGE || !STAGE.resize) { return; }
        STAGE.resize();
        setTimeout(STAGE.resize, 120);
        setTimeout(STAGE.resize, 400);
    }

    function onFullscreenChange() {
        syncButton();
        refreshStage();

        if (my.isActive()) { lockLandscape(); }
        else { unlockOrientation(); }
    }

    my.toggle = function () {
        if (!requestFn) {
            my.toast('Fullscreen is not available in this browser. On iPhone, use Share > Add to Home Screen to play without browser chrome.', 6000);
            return;
        }

        if (my.isActive()) {
            if (exitFn) {
                try { exitFn.call(document); } catch (e) { /* ignore */ }
            }
            return;
        }

        var result;
        try {
            // navigationUI hides the Android address bar where supported.
            result = requestFn.call(docEl, { navigationUI: 'hide' });
        }
        catch (e) {
            // Older Safari implementations reject the options argument.
            try { result = requestFn.call(docEl); }
            catch (e2) {
                my.toast('Fullscreen was blocked. Open the game in its own tab and try again.');
                return;
            }
        }

        if (result && typeof result.catch === 'function') {
            result.catch(function () {
                my.toast('Fullscreen was blocked. Open the game in its own tab and try again.');
            });
        }
    };

    function init() {
        button = document.getElementById('fs-toggle');
        toastEl = document.getElementById('fs-toast');

        if (button) {
            enterIcon = button.querySelector('.fs-icon-enter');
            exitIcon = button.querySelector('.fs-icon-exit');

            // An installed PWA (display: fullscreen/standalone) already has no
            // browser chrome, so the in-page button has nothing left to do.
            var installed = navigator.standalone === true ||
                (window.matchMedia && (window.matchMedia('(display-mode: fullscreen)').matches ||
                                       window.matchMedia('(display-mode: standalone)').matches));
            if (installed) { button.hidden = true; }

            button.addEventListener('click', function (e) {
                e.preventDefault();
                my.toggle();
            });
            syncButton();
        }

        document.addEventListener('fullscreenchange', onFullscreenChange);
        document.addEventListener('webkitfullscreenchange', onFullscreenChange);
        document.addEventListener('mozfullscreenchange', onFullscreenChange);
        document.addEventListener('MSFullscreenChange', onFullscreenChange);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    }
    else {
        init();
    }

    return my;
}());

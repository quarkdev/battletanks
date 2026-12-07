/*
 * PWA glue: service-worker registration, install prompt, and cache warm-up.
 *
 * The game preloader fetches every sprite and sound through <img>/<audio>.
 * On the very first visit the service worker may not be controlling the page
 * yet, so those requests bypass it. Once loading finishes we hand the list of
 * asset URLs (recorded by UTIL.asset) to the worker, which stores anything it
 * does not already have. That makes "visit once, then play offline" reliable.
 */
var PWA = (function () {
    'use strict';

    var my = {};

    var deferredPrompt = null;
    var warmAttempts = 0;

    my.lastWarm = null;

    my.init = function () {
        registerWorker();
        setupInstallUI();
        listenForWorkerMessages();

        window.addEventListener('online', function () {
            hideNotice();
        });
    };

    /* ---------------------------------------------------------------- */
    /* Service worker                                                    */
    /* ---------------------------------------------------------------- */

    function registerWorker() {
        if (!('serviceWorker' in navigator)) {
            return;
        }

        // Plain-HTTP LAN origins are not secure contexts; browsers refuse to
        // register a worker there. Nothing to do but keep playing online.
        if (!window.isSecureContext) {
            console.info('[pwa] service workers need HTTPS or localhost; offline mode disabled.');
            return;
        }

        navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (registration) {
            console.info('[pwa] service worker registered with scope', registration.scope);
        }).catch(function (error) {
            console.warn('[pwa] service worker registration failed', error);
        });
    }

    function listenForWorkerMessages() {
        if (!('serviceWorker' in navigator)) {
            return;
        }

        navigator.serviceWorker.addEventListener('message', function (event) {
            var data = event.data;
            if (data && data.type === 'CACHE_WARMED') {
                my.lastWarm = data;
                console.info('[pwa] offline cache warmed', data);
            }
        });
    }

    /* ---------------------------------------------------------------- */
    /* Asset warm-up                                                     */
    /* ---------------------------------------------------------------- */

    my.cacheGameAssets = function () {
        var urls = (window.UTIL && UTIL.asset && Array.isArray(UTIL.asset.urls)) ?
            UTIL.asset.urls.slice() : [];

        if (!urls.length || !('serviceWorker' in navigator) || !window.isSecureContext) {
            return;
        }

        warmAttempts = 0;
        postWarm(urls);
    };

    function postWarm(urls) {
        var controller = navigator.serviceWorker.controller;

        if (!controller) {
            // The worker claims the page shortly after activation; retry a
            // handful of times instead of dropping the warm-up.
            if (warmAttempts++ < 10) {
                setTimeout(function () {
                    postWarm(urls);
                }, 400);
            }
            return;
        }

        controller.postMessage({ type: 'CACHE_URLS', urls: urls });
    }

    /* ---------------------------------------------------------------- */
    /* Install prompt                                                    */
    /* ---------------------------------------------------------------- */

    function setupInstallUI() {
        var button = document.getElementById('install-app-btn');
        var note = document.getElementById('install-app-note');

        if (!button || !note) {
            return;
        }

        if (isStandalone()) {
            button.hidden = true;
            note.textContent = 'Installed - this app works offline.';
            return;
        }

        if (!window.isSecureContext) {
            button.disabled = true;
            button.textContent = 'Unavailable';
            note.textContent = 'Installing needs HTTPS or localhost.';
            return;
        }

        if (isIos()) {
            button.hidden = true;
            note.textContent = 'On iPhone/iPad: Share > Add to Home Screen.';
            return;
        }

        button.addEventListener('click', function () {
            if (!deferredPrompt) {
                note.textContent = 'Use your browser menu > Install app.';
                return;
            }

            deferredPrompt.prompt();
            deferredPrompt.userChoice.then(function (choice) {
                if (choice && choice.outcome === 'accepted') {
                    markInstalled();
                }
                deferredPrompt = null;
            });
        });

        window.addEventListener('beforeinstallprompt', function (event) {
            event.preventDefault();
            deferredPrompt = event;
            button.disabled = false;
            button.textContent = 'Install';
            note.textContent = 'Install for fullscreen, offline play.';
        });

        window.addEventListener('appinstalled', markInstalled);

        if (isStandalone()) {
            markInstalled();
        }
    }

    function markInstalled() {
        var button = document.getElementById('install-app-btn');
        var note = document.getElementById('install-app-note');
        if (button) {
            button.hidden = true;
        }
        if (note) {
            note.textContent = 'Installed - this app works offline.';
        }
    }

    function isStandalone() {
        return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
            (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
            window.navigator.standalone === true;
    }

    function isIos() {
        var ua = window.navigator.userAgent;
        if (/iphone|ipad|ipod/i.test(ua)) {
            return true;
        }
        // iPadOS 13+ reports itself as a Mac; touch points give it away.
        return /macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1;
    }

    /* ---------------------------------------------------------------- */
    /* Status notice                                                     */
    /* ---------------------------------------------------------------- */

    my.showAssetWarning = function (failedCount) {
        var notice = document.getElementById('app-notice');
        if (!notice) {
            return;
        }

        notice.textContent = failedCount + ' game file' + (failedCount === 1 ? '' : 's') +
            ' could not be loaded. Connect to the internet and reload once to cache them for offline play.';
        notice.hidden = false;

        setTimeout(hideNotice, 15000);
    };

    function hideNotice() {
        var notice = document.getElementById('app-notice');
        if (notice) {
            notice.hidden = true;
        }
    }

    /* ---------------------------------------------------------------- */

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', my.init);
    }
    else {
        my.init();
    }

    return my;
}());

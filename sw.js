/*
 * BattleTanks service worker.
 *
 * Strategy
 * --------
 *  - App shell (HTML, CSS, JS, JSON, fonts, icons) is precached at install so
 *    the game boots without a network. The shell is fetched network-first on
 *    navigation, so HTML changes show up immediately while online.
 *  - Game art and audio are cached at runtime (cache-first). The preloader
 *    downloads every asset on the first visit, and the page then asks the
 *    worker to top up anything that was fetched before the worker took
 *    control (see scripts/pwa.js + the CACHE_URLS message).
 *  - Same-origin scripts/styles/JSON use stale-while-revalidate so a deploy
 *    reaches players on their next load. Bump CACHE_VERSION to invalidate
 *    images/audio, which are cache-first.
 *
 * The worker only ever handles same-origin GETs. Backend endpoints under
 * models/ are left to the network.
 */
'use strict';

var CACHE_VERSION = 'v1';
var SHELL_CACHE = 'battletanks-shell-' + CACHE_VERSION;
var ASSET_CACHE = 'battletanks-assets-' + CACHE_VERSION;

var SHELL_URL = new URL('./', self.location.href).href;
var SCOPE_PATH = new URL('./', self.location.href).pathname;
var NAVIGATION_TIMEOUT_MS = 3500;
var WARM_CONCURRENCY = 6;

var SHELL_FILES = [
    './',
    './index.php',
    './manifest.webmanifest',

    // styles
    './css/style.css',
    './css/ui.css',
    './css/touch.css',
    './css/editor.css',
    './css/chat.css',
    './css/fonts.css',

    // fonts
    './fonts/cabin-condensed-latin-400.woff2',
    './fonts/cabin-condensed-latin-700.woff2',
    './fonts/droid-sans-mono-latin-400.woff2',

    // icons / PWA
    './images/icons/icon-180.png',
    './images/icons/icon-192.png',
    './images/icons/icon-512.png',
    './images/icons/icon-maskable-512.png',

    // images referenced by CSS / index.php before the asset preloader runs
    './images/ui/hud-gradient.png',
    './images/ui/stat-bar.png',
    './images/ui/dead-tank.png',
    './images/ui/dollar.png',
    './images/ui/ammo.png',
    './images/ui/map-prev.png',
    './images/ui/map-next.png',
    './images/ui/light-rectangle.png',
    './images/placeholders/map.png',

    // third-party libraries
    './scripts/jquery-2.1.0.min.js',
    './scripts/jquery-ui-1.10.4.custom.min.js',

    // game scripts (keep in sync with index.php)
    './scripts/init.js',
    './scripts/util.js',
    './scripts/eventemitter.js',
    './scripts/viewport.js',
    './scripts/canvas.js',
    './scripts/stage.js',
    './scripts/fullscreen.js',
    './scripts/global.js',
    './scripts/tank.js',
    './scripts/projectile.js',
    './scripts/destructible.js',
    './scripts/vfx.js',
    './scripts/lights.js',
    './scripts/powerup.js',
    './scripts/blueprint.js',
    './scripts/map.js',
    './scripts/setup.js',
    './scripts/load.js',
    './scripts/touch.js',
    './scripts/ui.js',
    './scripts/listener.js',
    './scripts/multiplayer.js',
    './scripts/main.js',
    './scripts/pwa.js',

    // data
    './json/blueprints/tanks.json',
    './json/blueprints/turrets.json',
    './json/blueprints/destructibles.json',
    './json/blueprints/maps.json',
    './json/blueprints/upgrades/passive.json',
    './json/gamepedia.json'
];

self.addEventListener('install', function (event) {
    event.waitUntil(precacheShell());
});

self.addEventListener('activate', function (event) {
    event.waitUntil(activateWorker());
});

self.addEventListener('fetch', function (event) {
    var request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    var url = new URL(request.url);
    if (url.origin !== self.location.origin) {
        return;
    }

    // High-score endpoints are dynamic and must not be served from cache.
    if (url.pathname.indexOf(SCOPE_PATH + 'models/') === 0) {
        return;
    }

    if (request.mode === 'navigate') {
        event.respondWith(navigationResponse(request));
        return;
    }

    if (isStaticAsset(request, url)) {
        event.respondWith(cacheFirst(request));
        return;
    }

    event.respondWith(staleWhileRevalidate(event));
});

self.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.type !== 'CACHE_URLS' || !Array.isArray(data.urls)) {
        return;
    }

    event.waitUntil(warmCache(event, data.urls, Boolean(data.force)));
});

function precacheShell() {
    return caches.open(SHELL_CACHE).then(function (cache) {
        return Promise.all(SHELL_FILES.map(function (url) {
            // One missing file must not break the whole install; the game
            // still runs and the runtime cache fills the gap later.
            return cache.add(new Request(url, { cache: 'reload' })).catch(function (error) {
                console.warn('[sw] could not precache ' + url, error);
            });
        }));
    });
}

function activateWorker() {
    return caches.keys().then(function (keys) {
        var stale = keys.filter(function (key) {
            return key.indexOf('battletanks-') === 0 && key !== SHELL_CACHE && key !== ASSET_CACHE;
        });

        return Promise.all(stale.map(function (key) {
            return caches.delete(key);
        })).then(function () {
            // Take control of pages that are already open, so the very first
            // visit can fill the cache for a later offline start.
            return self.clients.claim();
        });
    });
}

function navigationResponse(request) {
    return fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS).then(function (response) {
        if (response && response.ok) {
            var copy = response.clone();
            caches.open(SHELL_CACHE).then(function (cache) {
                cache.put(SHELL_URL, copy);
            });
        }
        return response;
    }).catch(function () {
        return caches.match(request, { ignoreSearch: true }).then(function (cached) {
            return cached || caches.match(SHELL_URL, { ignoreSearch: true });
        }).then(function (cached) {
            return cached || caches.match(new URL('index.php', SHELL_URL).href, { ignoreSearch: true });
        }).then(function (cached) {
            return cached || offlinePage();
        });
    });
}

function cacheFirst(request) {
    return caches.match(request, { ignoreSearch: true }).then(function (cached) {
        if (cached) {
            return cached;
        }

        return fetch(request).then(function (response) {
            // Only complete, same-origin responses are cacheable (206/opaque
            // responses would break later range or cross-origin reads).
            if (response && response.status === 200 && response.type === 'basic') {
                var copy = response.clone();
                caches.open(ASSET_CACHE).then(function (cache) {
                    cache.put(request, copy).catch(function () {});
                });
            }
            return response;
        }).catch(function () {
            return offlineAsset(request);
        });
    });
}

function staleWhileRevalidate(event) {
    var request = event.request;

    return caches.open(SHELL_CACHE).then(function (cache) {
        return cache.match(request, { ignoreSearch: true }).then(function (cached) {
            var network = fetch(request).then(function (response) {
                if (response && response.ok) {
                    cache.put(request, response.clone()).catch(function () {});
                }
                return response;
            }).catch(function () {
                return undefined;
            });

            if (cached) {
                // Keep the background update alive without delaying the page.
                event.waitUntil(network);
                return cached;
            }

            return network.then(function (response) {
                return response || offlineAsset(request);
            });
        });
    });
}

function warmCache(event, urls, force) {
    var seen = {};
    var queue = urls.filter(function (raw) {
        if (typeof raw !== 'string') {
            return false;
        }

        var url;
        try {
            url = new URL(raw, SHELL_URL);
        } catch (error) {
            return false;
        }

        if (url.origin !== self.location.origin || seen[url.href]) {
            return false;
        }

        if (!/\.(png|jpe?g|gif|webp|svg|ico|mp3|wav|ogg|woff2?|json)$/i.test(url.pathname)) {
            return false;
        }

        seen[url.href] = true;
        return true;
    }).map(function (raw) {
        return new URL(raw, SHELL_URL).href;
    });

    var index = 0;
    var stored = 0;
    var skipped = 0;
    var failed = 0;

    function next() {
        if (index >= queue.length) {
            return Promise.resolve();
        }

        var href = queue[index++];

        var proceed = force ? Promise.resolve(false) : caches.match(href, { ignoreSearch: true });
        return proceed.then(function (cached) {
            if (cached) {
                skipped++;
                return;
            }

            return fetch(href).then(function (response) {
                if (!response || response.status !== 200) {
                    failed++;
                    return;
                }

                return caches.open(ASSET_CACHE).then(function (cache) {
                    return cache.put(href, response).then(function () {
                        stored++;
                    }).catch(function () {
                        failed++;
                    });
                });
            }).catch(function () {
                failed++;
            });
        }).then(next);
    }

    var workers = [];
    for (var i = 0; i < WARM_CONCURRENCY; i++) {
        workers.push(next());
    }

    return Promise.all(workers).then(function () {
        if (event.source && event.source.postMessage) {
            event.source.postMessage({
                type: 'CACHE_WARMED',
                stored: stored,
                skipped: skipped,
                failed: failed,
                total: queue.length
            });
        }
    });
}

function isStaticAsset(request, url) {
    var destination = request.destination;
    if (destination === 'image' || destination === 'audio' || destination === 'video' || destination === 'font') {
        return true;
    }

    return /\.(png|jpe?g|gif|webp|svg|ico|mp3|wav|ogg|woff2?)$/i.test(url.pathname);
}

function fetchWithTimeout(request, timeoutMs) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
        controller.abort();
    }, timeoutMs);

    return fetch(request, { signal: controller.signal }).then(function (response) {
        clearTimeout(timer);
        return response;
    }, function (error) {
        clearTimeout(timer);
        throw error;
    });
}

function offlinePage() {
    var body = [
        '<!doctype html>',
        '<html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>BattleTanks - offline</title>',
        '<style>',
        'body{margin:0;display:flex;align-items:center;justify-content:center;',
        'min-height:100vh;background:#000;color:#fff;',
        "font-family:'Cabin Condensed',system-ui,sans-serif;text-align:center;padding:24px}",
        'h1{color:#0058b3;font-size:40px;margin:0 0 12px}',
        'p{max-width:440px;line-height:1.5;color:#c9c9c9}',
        'button{margin-top:20px;padding:10px 18px;font:inherit;color:#fff;background:#0058b3;',
        'border:0;border-radius:6px;cursor:pointer}',
        '</style></head><body><main>',
        '<h1>Battle Tanks</h1>',
        '<p>You are offline and the game has not finished caching its files yet. ',
        'Reconnect once, let the loading bar finish, and it will start offline next time.</p>',
        '<button onclick="location.reload()">Try again</button>',
        '</main></body></html>'
    ].join('');

    return new Response(body, {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
}

function offlineAsset(request) {
    var destination = request.destination;
    var type = destination === 'image' ? 'image/png' :
        destination === 'audio' ? 'audio/mpeg' :
        destination === 'font' ? 'font/woff2' :
        'text/plain';

    return new Response('', {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': type }
    });
}

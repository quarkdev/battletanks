/* Module: UI
 *
 * Small enhancements for the responsive menu screens:
 *   - keeps the volume sliders' numeric readouts in sync;
 *   - saves settings as soon as a control changes (the screen also saves on
 *     the way out, so this is only a safety net);
 *   - resets the scroll position when a screen is opened, so a long screen
 *     always starts at the top on a phone.
 *
 * All styling lives in css/ui.css; this module never builds markup.
 */

var UI = (function () {
    'use strict';

    var my = {};

    function volumeOutputFor(input) {
        if (!input || !input.id) { return; }
        var output = document.getElementById(input.id + '-value');
        if (output) {
            output.textContent = input.value + '%';
        }
    }

    my.syncSettings = function () {
        volumeOutputFor(document.getElementById('set-mscVol'));
        volumeOutputFor(document.getElementById('set-sfxVol'));
    };

    function saveSettings() {
        if (window.GLOBALS && GLOBALS.settings && typeof GLOBALS.settings.set === 'function') {
            GLOBALS.settings.set();
        }
    }

    function selectDeployTab(target) {
        var tabs = document.querySelectorAll('.deploy-tab');
        var panels = document.querySelectorAll('[data-deploy-panel]');

        for (var i = 0; i < tabs.length; i++) {
            var isActive = tabs[i].getAttribute('data-deploy-tab') === target;
            tabs[i].classList.toggle('is-active', isActive);
            tabs[i].setAttribute('aria-pressed', isActive ? 'true' : 'false');
        }

        for (var j = 0; j < panels.length; j++) {
            panels[j].classList.toggle('is-active', panels[j].getAttribute('data-deploy-panel') === target);
        }
    }

    my.showDeployTab = selectDeployTab;

    /* On narrow screens the tank and map panels would otherwise sit far apart
       vertically; the tabs let a player reach either one with a single tap. */
    function bindDeployTabs() {
        var tabs = document.querySelectorAll('.deploy-tab');
        if (!tabs.length) { return; }

        for (var i = 0; i < tabs.length; i++) {
            tabs[i].addEventListener('click', function () {
                selectDeployTab(this.getAttribute('data-deploy-tab'));

                var overlay = document.getElementById('prompt-pre-game-settings');
                if (overlay) { overlay.scrollTop = 0; }
            });
        }

        selectDeployTab('tank');
    }

    function bindSettingsScreen() {
        var screen = document.getElementById('settings-screen');
        if (!screen || !screen.addEventListener) { return; }

        screen.addEventListener('input', function (event) {
            var target = event.target;
            if (target && target.type === 'range') {
                volumeOutputFor(target);
            }
        });

        screen.addEventListener('change', function (event) {
            var target = event.target;
            if (!target || !target.tagName) { return; }
            if (target.tagName === 'SELECT' || (target.tagName === 'INPUT' && target.type === 'range')) {
                saveSettings();
            }
        });
    }

    function screenVisibility() {
        var screens = document.querySelectorAll('#ui-root > .overlay');
        var visible = 0;
        var menuVisible = false;

        for (var i = 0; i < screens.length; i++) {
            if (getComputedStyle(screens[i]).display === 'none') { continue; }
            visible++;
            if (screens[i].id === 'main-menu') { menuVisible = true; }
        }

        return { any: visible > 0, menuOnly: visible === 1 && menuVisible };
    }

    function syncScreenChrome() {
        // The pause / fullscreen chrome belongs to gameplay. Hide it on every
        // screen except the main menu, where it does not have a header to cover
        // and remains a convenient way to enter fullscreen.
        var state = screenVisibility();
        document.body.classList.toggle('screen-open', state.any);
        document.body.classList.toggle('menu-open', state.menuOnly);
    }

    /* jQuery's show()/fadeIn() only flips the inline display value, so watch
       those attributes instead of patching every call site. */
    function bindScreenObserver() {
        var root = document.getElementById('ui-root');
        if (!root || !window.MutationObserver) { return; }

        var observer = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var el = mutations[i].target;
                if (!el.classList || !el.classList.contains('overlay')) { continue; }
                if (el.style.display && el.style.display !== 'none') {
                    el.scrollTop = 0;
                }
            }

            syncScreenChrome();
        });

        observer.observe(root, {
            attributes: true,
            attributeFilter: ['style'],
            subtree: true
        });
    }

    function init() {
        bindSettingsScreen();
        bindDeployTabs();
        bindScreenObserver();
        my.syncSettings();
        syncScreenChrome();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    }
    else {
        init();
    }

    return my;
}());

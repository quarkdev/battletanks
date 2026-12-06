/* Module: TOUCH
 *
 * Streamlined touch controls:
 *
 *   - The MOVE stick is a 360-degree steering control. Push it in any screen
 *     direction and the tank rotates to face that direction and drives forward.
 *     The further it is pushed, the faster it drives. To reverse, push the
 *     opposite direction and the tank turns around.
 *
 *   - Touch and hold anywhere on the battlefield (outside the MOVE stick) to
 *     aim the turret at that point and fire continuously, like holding down the
 *     left mouse button on desktop. Releasing stops firing; the turret keeps
 *     its last screen-space aim point.
 *
 * The module only produces input state; main.js/update() consumes it. Keyboard
 * and mouse still work independently.
 */

var TOUCH = (function () {
    var my = {};

    var DEADZONE = 0.15;
    var AIM_DISTANCE = 640; // world units; only the fallback direction matters

    var move = { x: 0, y: 0, active: false };
    var aim = { mX: 0, mY: 0, hasPoint: false };
    var firing = false;

    var gameActive = false;
    var preference = 'auto';
    var hasTouch = false;

    var moveEl = null;
    var moveKnob = null;
    var pauseEl = null;
    var aimHintEl = null;

    var movePointerId = null;
    var aimTouchId = null;
    var rotateHintShown = false;

    function detectTouch() {
        try {
            if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
                return true;
            }

            var ua = navigator.userAgent || '';
            var mobileUa = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua);
            return mobileUa && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
        }
        catch (e) {
            return false;
        }
    }

    function readPreference() {
        var pref = 'auto';
        try {
            if (window.GLOBALS && GLOBALS.settings && GLOBALS.settings.touch) {
                pref = GLOBALS.settings.touch;
            }
        }
        catch (e) { /* keep auto */ }

        preference = pref === 'on' || pref === 'off' ? pref : 'auto';
    }

    my.isEnabled = function () {
        if (preference === 'on') { return true; }
        if (preference === 'off') { return false; }
        return hasTouch;
    };

    my.isActive = function () {
        return gameActive && my.isEnabled();
    };

    function applyVisibility() {
        var visible = my.isActive();
        var ui = document.getElementById('touch-ui');

        document.body.classList.toggle('touch-game', visible);
        if (ui) { ui.setAttribute('aria-hidden', visible ? 'false' : 'true'); }
    }

    function resetKnob(knob) {
        if (knob) { knob.style.transform = 'translate(-50%, -50%)'; }
    }

    function releaseMove() {
        if (moveEl) { moveEl.classList.remove('is-touched'); }
        movePointerId = null;
        move.x = 0;
        move.y = 0;
        move.active = false;
        resetKnob(moveKnob);
    }

    function releaseAim() {
        aimTouchId = null;
        firing = false;
    }

    function releaseAll() {
        releaseMove();
        releaseAim();
    }

    function updateMoveStick(evt) {
        var rect = moveEl.getBoundingClientRect();
        if (!rect.width || !rect.height) { return; }

        var centerX = rect.left + rect.width / 2;
        var centerY = rect.top + rect.height / 2;
        var travel = rect.width * 0.27;

        var dx = evt.clientX - centerX;
        var dy = evt.clientY - centerY;
        var distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > travel) {
            dx = dx / distance * travel;
            dy = dy / distance * travel;
        }

        if (moveKnob) {
            moveKnob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        }

        move.x = dx / travel;
        move.y = dy / travel;
        move.active = true;
    }

    function attachMoveStick(el) {
        if (!el) { return; }

        el.addEventListener('pointerdown', function (e) {
            if (!my.isActive()) { return; }
            if (movePointerId !== null) { return; } // one finger for the stick

            e.preventDefault();
            movePointerId = e.pointerId;
            el.classList.add('is-touched');

            if (el.setPointerCapture) {
                try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            }

            updateMoveStick(e);
        });

        el.addEventListener('pointermove', function (e) {
            if (movePointerId !== e.pointerId) { return; }
            e.preventDefault();
            updateMoveStick(e);
        });

        var end = function (e) {
            if (movePointerId !== e.pointerId) { return; }
            releaseMove();
        };

        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
        el.addEventListener('lostpointercapture', end);
    }

    function findTouchById(list, id) {
        if (!list) { return null; }
        for (var i = 0; i < list.length; i++) {
            if (list[i].identifier === id) { return list[i]; }
        }
        return null;
    }

    function setAimFromTouch(touch) {
        if (!canvas || !UTIL) { return; }

        var point = UTIL.getMousePos(canvas, touch);
        aim.mX = point.mX;
        aim.mY = point.mY;
        aim.hasPoint = true;
        firing = true;

        // Keep the shared cursor position in sync so enemy hitpoint tooltips
        // behave like they do under the desktop mouse.
        mousePos = point;

        if (aimHintEl) { aimHintEl.classList.add('is-hidden'); }
    }

    function attachAimSurface() {
        var canvasUi = document.getElementById('canvas-ui-wrap');
        var stageEl = document.getElementById('stage');
        if (!canvas || !canvasUi || !canvasUi.addEventListener) { return; }

        // Accept touches on the canvas, the letterbox around it and the
        // non-interactive stage surface, but not on interactive HUD elements
        // (shop, inventory, prompts) or overlays.
        function isAimTarget(target) {
            return target === canvas || target === canvasUi || target === stageEl;
        }

        canvasUi.addEventListener('touchstart', function (e) {
            if (!my.isActive()) { return; }
            if (!isAimTarget(e.target)) { return; }
            e.preventDefault();

            if (aimTouchId !== null) { return; } // one aim finger at a time

            var touch = e.changedTouches && e.changedTouches[0];
            if (!touch) { return; }

            aimTouchId = touch.identifier;
            setAimFromTouch(touch);
        }, { passive: false });

        canvasUi.addEventListener('touchmove', function (e) {
            if (aimTouchId === null) { return; }

            var touch = findTouchById(e.changedTouches, aimTouchId) ||
                        findTouchById(e.touches, aimTouchId);
            if (!touch) { return; }

            e.preventDefault();
            setAimFromTouch(touch);
        }, { passive: false });

        var end = function (e) {
            if (aimTouchId === null) { return; }

            var ended = findTouchById(e.changedTouches, aimTouchId);
            if (!ended && e.changedTouches && e.changedTouches.length > 0) { return; }

            aimTouchId = null;
            firing = false;
        };

        canvasUi.addEventListener('touchend', end);
        canvasUi.addEventListener('touchcancel', end);
    }

    my.startGame = function () {
        gameActive = true;
        aim.hasPoint = false;
        aim.mX = 0;
        aim.mY = 0;
        firing = false;
        aimTouchId = null;
        releaseAll();
        readPreference();
        applyVisibility();

        if (aimHintEl) { aimHintEl.classList.remove('is-hidden'); }

        if (my.isActive() && !rotateHintShown && window.innerHeight > window.innerWidth && window.FULLSCREEN) {
            rotateHintShown = true;
            FULLSCREEN.toast('Rotate your device to landscape for the best view.', 4000);
        }
    };

    my.resume = function () {
        gameActive = true;
        releaseAll();
        readPreference();
        applyVisibility();
    };

    my.hide = function () {
        gameActive = false;
        releaseAll();
        applyVisibility();
    };

    my.refreshMode = function () {
        readPreference();
        applyVisibility();
    };

    my.moveActive = function () {
        return my.isActive() && move.active;
    };

    my.getMoveVector = function () {
        var magnitude = Math.sqrt(move.x * move.x + move.y * move.y);

        if (magnitude <= DEADZONE) {
            return { magnitude: 0, angle: 0 };
        }

        var scaled = Math.min(1, (magnitude - DEADZONE) / (1 - DEADZONE));

        // World angle: 0 = right, 90 = up. Screen y points down.
        var angle = Math.atan2(-move.y, move.x) * 180 / Math.PI;
        angle = (angle + 360) % 360;

        return { magnitude: scaled, angle: angle };
    };

    my.aimActive = function () {
        if (!my.isActive()) { return false; }
        if (aim.hasPoint) { return true; }

        // On a real touch device, fall back to the hull angle before the first
        // battlefield touch (mousePos is meaningless there). On a desktop with
        // touch controls forced on, keep mouse aiming until a touch is used.
        return hasTouch;
    };

    my.getAimTarget = function (tank) {
        var t = tank.config;

        if (aim.hasPoint) {
            var xView = (typeof camera !== 'undefined' && camera) ? camera.xView : 0;
            var yView = (typeof camera !== 'undefined' && camera) ? camera.yView : 0;
            var worldX = aim.mX + xView;
            var worldY = aim.mY + yView;
            var dx = worldX - t.oX;
            var dy = worldY - t.oY;

            // Avoid snapping to an arbitrary angle when the touch is exactly on
            // the tank; fall through to the hull direction instead.
            if (dx * dx + dy * dy > 4) {
                return { x: worldX, y: worldY };
            }
        }

        var rad = t.hAngle * Math.PI / 180;
        return {
            x: t.oX + Math.cos(rad) * AIM_DISTANCE,
            y: t.oY + Math.sin(rad) * AIM_DISTANCE
        };
    };

    my.isFiring = function () {
        return my.isActive() && firing;
    };

    function onBlur() {
        releaseAll();
    }

    function init() {
        hasTouch = detectTouch();
        readPreference();

        moveEl = document.getElementById('touch-move');
        pauseEl = document.getElementById('touch-pause');
        aimHintEl = document.getElementById('touch-aim-hint');

        if (!moveEl) { return; }

        moveKnob = moveEl.querySelector('.touch-stick-knob');

        attachMoveStick(moveEl);
        attachAimSurface();

        if (pauseEl) {
            pauseEl.addEventListener('click', function (e) {
                e.preventDefault();
                if (typeof pause === 'function') { pause(); }
            });
        }

        window.addEventListener('blur', onBlur);
        window.addEventListener('orientationchange', releaseAll);
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) { onBlur(); }
        });

        // Fallback for browsers where setPointerCapture is unavailable or
        // fails: a finger lifted outside the stick must still release it.
        var releaseMatchingPointer = function (e) {
            if (movePointerId === e.pointerId) { releaseMove(); }
        };
        document.addEventListener('pointerup', releaseMatchingPointer);
        document.addEventListener('pointercancel', releaseMatchingPointer);

        var touchUi = document.getElementById('touch-ui');
        if (touchUi) {
            touchUi.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        }

        var canvasUi = document.getElementById('canvas-ui-wrap');
        if (canvasUi) {
            canvasUi.addEventListener('contextmenu', function (e) {
                if (my.isActive()) { e.preventDefault(); }
            });
        }

        applyVisibility();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    }
    else {
        init();
    }

    return my;
}());

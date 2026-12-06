/* Module: STAGE
 *
 * Fits the game to the browser window.
 *
 * The game keeps drawing on the original 1024x608 canvas, so all gameplay,
 * camera and world coordinates stay exactly as they were. This module only
 * scales the surrounding "stage" (canvas + HUD + menus) up or down with a CSS
 * transform, preserving its aspect ratio and letterboxing the remainder.
 */

var STAGE = (function () {
    var my = {};

    // Design box: the 1024x608 canvas plus the external health bar (1024x20)
    // that sits underneath it.
    my.DESIGN_WIDTH = 1026;
    my.DESIGN_HEIGHT = 630;

    // Current uniform scale factor (1 = unscaled).
    my.scale = 1;

    my.computeScale = function () {
        var w = window.innerWidth || document.documentElement.clientWidth || 0;
        var h = window.innerHeight || document.documentElement.clientHeight || 0;

        var scale = Math.min(w / my.DESIGN_WIDTH, h / my.DESIGN_HEIGHT);

        // Never collapse to nothing, and keep the composited layer reasonable
        // on very large or very small displays.
        return Math.max(0.2, Math.min(scale, 4));
    };

    my.resize = function () {
        var stage = document.getElementById('stage');

        if (!stage) { return; }

        my.scale = my.computeScale();
        stage.style.transform = 'scale(' + my.scale + ')';
    };

    return my;
}());

(function bindStageResize() {
    window.addEventListener('resize', STAGE.resize);
    window.addEventListener('orientationchange', STAGE.resize);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', STAGE.resize);
    }
    else {
        STAGE.resize();
    }
}());

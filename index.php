<!DOCTYPE html>
<html lang="en">
<head>
<title>BattleTanks</title>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#070b12">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Battle Tanks">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="images/icons/icon-180.png">
<!-- Fonts are self-hosted: no CDN, available offline. -->
<link rel="stylesheet" type="text/css" href="css/fonts.css">
<link rel="stylesheet" type="text/css" href="css/style.css">
<link rel="stylesheet" type="text/css" href="css/ui.css">
<link rel="stylesheet" type="text/css" href="css/touch.css">
<link rel="stylesheet" type="text/css" href="css/editor.css">
<link rel="stylesheet" type="text/css" href="css/chat.css">
<script src="scripts/jquery-2.1.0.min.js"></script>
<script src="scripts/jquery-ui-1.10.4.custom.min.js"></script>
</head>
<body class="screen-open">
<!-- Inline SVG icon sprite: one network-free source for every UI icon. -->
<svg id="icon-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12 8 5.2Z" fill="currentColor"/></symbol>
    <symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.5-3.2 2.6-5 5.5-5s5 1.8 5.5 5"/><path d="M16 5.4a3 3 0 0 1 0 5.7"/><path d="M17.5 14.8c1.7.7 2.7 2.3 3 4.7"/></symbol>
    <symbol id="i-trophy" viewBox="0 0 24 24"><path d="M8 4h8v4.5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11"/><path d="M16 6h3v1.5A3.5 3.5 0 0 1 15.5 11"/><path d="M12 12.5V16"/><path d="M8.5 20h7"/><path d="M10 16h4l1 4H9l1-4Z"/></symbol>
    <symbol id="i-map" viewBox="0 0 24 24"><path d="m3.5 6.5 5-2 7 2.5 5-2v13l-5 2-7-2.5-5 2v-13Z"/><path d="M8.5 4.5v13"/><path d="M15.5 7v13"/></symbol>
    <symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5A2.5 2.5 0 0 1 4 20.5Z"/><path d="M8 7h7M8 10.5h5"/></symbol>
    <symbol id="i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></symbol>
    <symbol id="i-arrow-left" viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/><path d="M7.5 12H21"/></symbol>
    <symbol id="i-arrow-right" viewBox="0 0 24 24"><path d="m9.5 5 7 7-7 7"/><path d="M16.5 12H3"/></symbol>
    <symbol id="i-chevron-right" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
    <symbol id="i-pause" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></symbol>
    <symbol id="i-volume" viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4v-5Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></symbol>
    <symbol id="i-music" viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></symbol>
    <symbol id="i-download" viewBox="0 0 24 24"><path d="M12 3v11"/><path d="m7.5 10 4.5 4.5 4.5-4.5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/></symbol>
    <symbol id="i-upload" viewBox="0 0 24 24"><path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17"/></symbol>
    <symbol id="i-expand" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></symbol>
    <symbol id="i-shrink" viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></symbol>
    <symbol id="i-coins" viewBox="0 0 24 24"><ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/><path d="M5 10.5v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/></symbol>
    <symbol id="i-ammo" viewBox="0 0 24 24"><path d="M8 4h8l1 6v9a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l1-6Z"/><path d="M8.5 10h7"/><path d="M12 4v6"/></symbol>
    <symbol id="i-skull" viewBox="0 0 24 24"><path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.3 1 4.1 2.5 5.3V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-3.2c1.5-1.2 2.5-3 2.5-5.3A7.5 7.5 0 0 0 12 3Z"/><circle cx="9" cy="10.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="10.5" r="1.4" fill="currentColor" stroke="none"/><path d="M10.5 21v-2.5M13.5 21v-2.5"/></symbol>
    <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 5 6v5.5c0 4.2 2.9 7.7 7 9.5 4.1-1.8 7-5.3 7-9.5V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></symbol>
    <symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></symbol>
    <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 2.5 5 13.5h5l-1 8 8-11h-5l1-8Z"/></symbol>
    <symbol id="i-cart" viewBox="0 0 24 24"><path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.2a1.5 1.5 0 0 0 1.5-1.2L20.5 7H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
    <symbol id="i-minus" viewBox="0 0 24 24"><path d="M5 12h14"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></symbol>
    <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-1.6 6"/><path d="M20 4.5V11h-6.5"/></symbol>
    <symbol id="i-home" viewBox="0 0 24 24"><path d="m3.5 11 8.5-7 8.5 7"/><path d="M6 9.5V20h12V9.5"/></symbol>
    <symbol id="i-phone" viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 5.5h3M11 18.5h2"/></symbol>
    <symbol id="i-wifi-off" viewBox="0 0 24 24"><path d="m3 3 18 18"/><path d="M8.5 15.5a5 5 0 0 1 7 0"/><path d="M5.5 12a9.5 9.5 0 0 1 3.2-2"/><path d="M2.5 8.5A14 14 0 0 1 8 5.7"/><path d="M16 5.5a14 14 0 0 1 5.5 3"/><path d="M14 9.7a9.5 9.5 0 0 1 4.5 2.3"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/></symbol>
    <symbol id="i-waves" viewBox="0 0 24 24"><path d="M3 8h13l-3-3"/><path d="M3 14h17l-3-3"/><path d="M3 20h9l-3-3"/></symbol>
    <symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></symbol>
</svg>

<div id="canvas-ui-wrap">
    <div id="stage">
    <div id="canvas-wrap">
        <canvas id="game-screen" width="1024" height="608" oncontextmenu="return false;"></canvas>
        <!--<div id="light-box-radial" class="hud"></div>-->
        <div class="hud-gradient hud" aria-hidden="true"></div>
        <canvas id="minimap-bg" width="228" height="228" oncontextmenu="return false;"></canvas>
        <canvas id="minimap" width="228" height="228" oncontextmenu="return false;"></canvas>
        <div id="kill-count" class="hud" aria-label="Tanks destroyed">0</div>
        <div id="gold-count" class="hud" aria-label="Gold">1</div>
        <div id="ammo-count" class="hud" aria-label="Ammo">0</div>
        <div id="text-overlay-center" class="hud"></div>
        <div id="text-overlay-top" class="hud"></div>
    </div>

    <div id="external-hud" class="non-interactive">
        <div id="health-bar" class="non-interactive">
            <div id="current-health-anim" class="non-interactive">
                <div id="current-health" class="non-interactive">
                </div>
            </div>
            <div id="hNum" class="non-interactive">
            </div>
        </div>
    </div>

    <div id="combat-log"></div>
    <div id="editor-ui"></div>
    </div><!-- /#stage -->

    <!-- All menus and full-screen screens render here, OUTSIDE the scaled
         stage, so their type and controls stay at real CSS pixel sizes on every
         display (a 1026x630 stage would shrink a 56px button to ~20px on a
         phone). -->
    <div id="ui-root">
        <?php
            // include ui screens
            include 'screens/progress.html';
            include 'screens/main_menu.html';
            include 'screens/multiplayer.html';
            include 'screens/halloffame.html';
            include 'screens/settings.html';
            include 'screens/gamepedia.html';
            include 'screens/pause.html';
            include 'screens/editor.html';
            include 'screens/map_properties.html';
                include 'screens/add_wave/add_wave.html';
                include 'screens/add_wave/update_wave.html';
                    include 'screens/add_wave/add_spawn.html';

            include 'screens/gameover.html';
            include 'screens/pre_game.html';
            include 'screens/prompt_map_name.html';
            include 'screens/prompt_map_name_export.html';
            include 'screens/prompt_map_import.html';
            include 'screens/prompt_map_load.html';
            include 'screens/upgrades.html';
            include 'screens/consumables.html';
        ?>
    </div>

    <!-- Touch-sized in-game controls. Kept out of the CSS-scaled stage so they
         keep real finger-sized hit areas. -->
    <div id="hud-fixed">
        <div id="shop-ui" class="hud">
            <div class="shop-hud-panel">
                <span class="shop-hud-title">SHOP</span>
                <button class="shop-btn" type="button" onclick="showShopScreen('upgrades')">
                    <svg class="icon" aria-hidden="true"><use href="#i-bolt"></use></svg>
                    <span>Upgrades</span>
                </button>
                <button class="shop-btn" type="button" onclick="showShopScreen('consumables')">
                    <svg class="icon" aria-hidden="true"><use href="#i-target"></use></svg>
                    <span>Consumables</span>
                </button>
            </div>
        </div>
        <div id="inventory-hud" class="hud"></div>
        <button id="wave-skip" class="hud-action" type="button" onclick="UTIL.skipWaveCountDown()">
            <svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>
            <span>Skip wait</span>
        </button>
    </div>
</div>

<!-- Touch controls. These live outside #stage on purpose: the stage is CSS-scaled
     to fit the window, while thumb controls must stay a constant, finger-sized
     size regardless of the game's scale. -->
<div id="touch-ui" class="touch-ui noselect" aria-hidden="true">
    <div id="touch-move" class="touch-stick" role="group" aria-label="Movement joystick">
        <span class="touch-stick-label">MOVE</span>
        <div class="touch-stick-knob"></div>
    </div>
    <div id="touch-aim-hint" class="touch-aim-hint" aria-hidden="true">
        <span class="touch-aim-hint-icon">&#8853;</span>
        <span class="touch-aim-hint-text">TOUCH + HOLD<br>TO AIM &amp; FIRE</span>
    </div>
</div>

<div id="screen-chrome" class="screen-chrome noselect">
    <button id="touch-pause" class="chrome-btn" type="button" aria-label="Pause game" title="Pause">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"></path>
        </svg>
    </button>
    <button id="fs-toggle" class="chrome-btn" type="button" aria-label="Enter fullscreen" title="Toggle fullscreen">
        <svg class="fs-icon-enter" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
        <svg class="fs-icon-exit" viewBox="0 0 24 24" aria-hidden="true" focusable="false" hidden>
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
        </svg>
    </button>
</div>

<div id="fs-toast" class="fs-toast" role="status" aria-live="polite"></div>

<div id="app-notice" class="app-notice" role="status" aria-live="polite" hidden></div>

<!-- Ok, let's start unloading our Javascript payload -->
<script type="text/javascript" src="scripts/init.js"></script>
<script type="text/javascript" src="scripts/util.js"></script>
<script type="text/javascript" src="scripts/eventemitter.js"></script>
<script type="text/javascript" src="scripts/viewport.js"></script>
<script type="text/javascript" src="scripts/canvas.js"></script>
<script type="text/javascript" src="scripts/stage.js"></script>
<script type="text/javascript" src="scripts/fullscreen.js"></script>
<script type="text/javascript" src="scripts/global.js"></script>
<script type="text/javascript" src="scripts/tank.js"></script>
<script type="text/javascript" src="scripts/projectile.js"></script>
<script type="text/javascript" src="scripts/destructible.js"></script>
<script type="text/javascript" src="scripts/vfx.js"></script>
<script type="text/javascript" src="scripts/lights.js"></script>
<script type="text/javascript" src="scripts/powerup.js"></script>
<script type="text/javascript" src="scripts/blueprint.js"></script>
<script type="text/javascript" src="scripts/map.js"></script>
<script type="text/javascript" src="scripts/setup.js"></script>
<script type="text/javascript" src="scripts/load.js"></script>
<script type="text/javascript" src="scripts/touch.js"></script>
<script type="text/javascript" src="scripts/ui.js"></script>
<script type="text/javascript" src="scripts/listener.js"></script>
<script type="text/javascript" src="scripts/multiplayer.js"></script>
<script type="text/javascript" src="scripts/main.js"></script>
<script type="text/javascript" src="scripts/pwa.js"></script>
</body>
</html>

<!DOCTYPE html>
<html lang="en">
<head>
<title>BattleTanks</title>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Battle Tanks">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="images/icons/icon-180.png">
<link href='http://fonts.googleapis.com/css?family=Cabin+Condensed' rel='stylesheet' type='text/css'>
<link href='http://fonts.googleapis.com/css?family=Droid+Sans+Mono' rel='stylesheet' type='text/css'>
<link rel="stylesheet" href="//maxcdn.bootstrapcdn.com/font-awesome/4.3.0/css/font-awesome.min.css">
<link rel="stylesheet" type="text/css" href="css/style.css">
<link rel="stylesheet" type="text/css" href="css/touch.css">
<link rel="stylesheet" type="text/css" href="css/editor.css">
<link rel="stylesheet" type="text/css" href="css/chat.css">
<script src="scripts/jquery-2.1.0.min.js"></script>
<script src="scripts/jquery-ui-1.10.4.custom.min.js"></script>
<script src="https://cdn.socket.io/socket.io-1.3.4.js"></script>
</head>
<body>
<div id="canvas-ui-wrap">
    <div id="stage">
    <div id="canvas-wrap">
        <canvas id="game-screen" width="1024" height="608" oncontextmenu="return false;"></canvas>
        <!--<div id="light-box-radial" class="hud"></div>-->
        <div style="width: 100%; height: 610px; background: url(images/ui/hud-gradient.png) center repeat-x; display: block; position: absolute; top: 0;" class="hud"></div>
        <canvas id="minimap-bg" width="228" height="228" oncontextmenu="return false;"></canvas>
        <canvas id="minimap" width="228" height="228" oncontextmenu="return false;"></canvas>
        <div id="kill-count" class="hud">0</div>
        <div id="gold-count" class="hud">1</div>
        <div id="ammo-count" class="hud">0</div>
        <div id="inventory-hud" class="hud" style="pointer-events: auto;"></div>
        <div id="shop-ui" class="hud">
            <span style="font-weight: bold;">SHOP</span>
            <hr>
            <span class="shop-btn" onclick="showShopScreen('upgrades')">Upgrades</span><br>
            <span class="shop-btn" onclick="showShopScreen('consumables')">Consumables</span>
        </div>
        <div id="text-overlay-center" class="hud"></div>
        <div id="text-overlay-top" class="hud"></div>
        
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
    
    <div id="external-hud" class="non-interactive">
        <div id="health-bar" class="non-interactive">
            <div id="current-health-anim" class="non-interactive">
                <div id="current-health" class="non-interactive">
                </div>  
            </div>
            <div id="hNum" class="non-interactive" style="color: #fff; text-shadow: 0px 0px 8px rgba(0, 0, 0, 1);">
            </div>
        </div>
    </div>
    
    <div id="combat-log"></div>
    <div id="editor-ui"></div>
    </div><!-- /#stage -->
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
<script type="text/javascript" src="scripts/listener.js"></script>
<script type="text/javascript" src="scripts/multiplayer.js"></script>
<script type="text/javascript" src="scripts/main.js"></script>
</body>
</html>
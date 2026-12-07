/* Module: LISTENER */

// Open the wave-break shop screens from the pause menu or the in-game SHOP
// panel. Kept in one place so touch users get a large target too.
function showShopScreen(kind) {
    if (ui_location !== 'game' || GLOBALS.botCount !== 0) { return; }

    if ($('#pause-menu').css('display') === 'none') { pause(); }

    if (kind === 'upgrades') {
        TANK.upgrade.refresh();
        $('#upgrades-screen').show();
    }
    else {
        TANK.consumable.refresh();
        $('#consumables-screen').show();
    }
}

// EVENT LISTENERS
function attachMenuEventListeners() {
    $('#start-game').click(function () {
        // hide menu
        $('.overlay').hide();
        
        // retrieve all tank blueprints
        GLOBALS.tankSelection.blueprints = BLUEPRINT.getByType('tanks');
        
        // update initial stats
        UTIL.gui.updateTankStats();
        
        GLOBALS.map.current = maps[GLOBALS.map.index];
        UTIL.gui.selectMap('init');
        
        // show pre-game settings
        $('#prompt-pre-game-settings').show();

        // Always start on the tank tab so the deployment screen has a
        // predictable first step on phones.
        if (window.UI && UI.showDeployTab) { UI.showDeployTab('tank'); }
    });
    
    $('#multiplayer').click(function () {
        // hide menu
        $('.overlay').hide();
        
        // connect to websocket server
        MULT.connect();
        
        $('#multiplayer-screen').show();
    });
    
    $('.start-battle-ok').click(function () {
        // hide menu
        $('.overlay').hide();
        
        // reset and show hud counters
        $('#text-overlay-top').html('');
        $('#text-overlay-center').html('');
        $('#kill-count').html('0');
        $('#gold-count').html('0');
        $('#ammo-count').html('0');
        TANK.upgrade.reset();
        TANK.consumable.reset();
        $('.hud').show();
        
        // start game
        start();
    });
    
    $('#tank-next').click(function () {
        UTIL.gui.updateTankStats('next');
    });
    
    $('#tank-prev').click(function () {
        UTIL.gui.updateTankStats('prev');
    });
    
    $('#ms-next').click(function () {
        UTIL.gui.selectMap('next');
    });
    
    $('#ms-prev').click(function () {
        UTIL.gui.selectMap('prev');
    });
    
    $('#hall-of-fame').click(function () {
        // hide menu
        $('.overlay').fadeOut();
        $('#hof').show();
        UTIL.getHighScores();
    });
    
    $('#map-builder').click(function () {
        // hide menu
        $('.overlay').fadeOut();
        // start map editor
        startMapEditor();
    });
    
    $('.continue-game').click(function () {
        // hide menu
        $('.overlay').hide();
        // continue what we were doing
        then = performance.now();
        if (ui_location == 'game') {
            main();

            // resume timers
            UTIL.timer.resumeAll();
            UTIL.playMusic(backgroundMusic);
            if (typeof TOUCH !== 'undefined') { TOUCH.resume(); }
        }
        if (ui_location == 'editor') editor();
    });
    
    $('.main-menu').click(function() {
        UTIL.stopMusic(backgroundMusic);
        LOAD.worker.terminateAll();
        if (typeof TOUCH !== 'undefined') { TOUCH.hide(); }
    
        cancelAnimationFrame(mainAnimation);
        cancelAnimationFrame(editorAnimation);
        
        clearInterval(waveCountDown);
        
        document.getElementById('combat-log').innerHTML = ''; // clear logs
    
        // hide menu
        $('.overlay').hide();
        $('.hud').hide();
        // goto menu
        menu();
    });
    
    $('#gamepedia').click(function () {
        $('.overlay').hide();
        $('#gamepedia-screen').fadeIn();
    });
    
    $('#settings').click(function () {
        $('.overlay').hide();
        
        $('#settings-screen').fadeIn();
    });
}

function attachEditorEventListeners() {

    $('#map-properties').click(function () {
        $('.overlay').hide();
        $('#map-properties-screen').show();
    });
    
    $('#load-map').click(function () {

        // hide menu
        $('.overlay').hide();
        // show prompt
        $('#prompt-map-load').show();
    });
    
    $('#load-map-ok').click(function () {
        // we have the map name, so we can load it to the editor.
        MAP.loadToEditor();
        // hide menu
        editor();
        $('.overlay').fadeOut();
        
    });

    $('#save-map').click(function () {

        // hide menu
        $('.overlay').hide();
        // show save prompt
        $('#prompt-map-name').show();
    });
    
    $('#save-map-ok').click(function () {
        // we have the map name, so we can save it.
        
        var name = document.getElementById('map-name').value;
        var desc = document.getElementById('map-desc').value;
        
        name = name === '' ? 'Unnamed Map' : name;
        desc = desc === '' ? 'No description.' : desc;
        
        MAP.save(name, desc);
        
        // hide menu
        editor();
        $('.overlay').fadeOut();
        
    });
    
    $('#export-map').click(function () {
        // hide menu
        $('.overlay').hide();
        // show prompt
        $('#prompt-map-name-export').show();
    });
    
    $('#save-map-ex-ok').click(function () {
        // we have the map name, so we can save it.
        
        var name = document.getElementById('map-name-ex').value;
        var desc = document.getElementById('map-desc-ex').value;
        
        name = name === '' ? 'Unnamed Map' : name;
        desc = desc === '' ? 'No description.' : desc;
        
        //MAP.exportToString(name);
        MAP.exportToJSON(name, desc);
        
        // hide menu
        editor();
        $('.overlay').fadeOut();
        
    });
    
    $('#import-map').click(function () {

        // hide menu
        $('.overlay').hide();
        // show prompt
        $('#prompt-map-import').show();
    });
    
    $('#import-map-ok').click(function () {
        // we have the map name, so we can save it.
        
        var mapStr = document.getElementById('map-string').value;
        
        //MAP.importFromString(mapStr);
        MAP.importFromJSON(mapStr);
        
        // hide menu
        editor();
        $('.overlay').fadeOut();
        
    });
}

function attachGameEventListeners() {
    addEventListener('keydown', gameKeyDownEvent, false);
    addEventListener('keyup', gameKeyUpEvent, false);
    canvas.addEventListener('mousemove', gameMouseMoveEvent, false);
    canvas.addEventListener('mousedown', gameMouseDownEvent, false);
    canvas.addEventListener('mouseup', gameMouseUpEvent, false);
}

function gameKeyDownEvent(e) {
    if (e.keyCode == 27) {
        pause(); // pause the game
    }
    else if (e.keyCode == 77) {
        UTIL.toggleMiniMap();
    }
    else if (e.keyCode === 85 && e.altKey) {
        // letter u, show upgrades screen if in-game
        if ($('#upgrades-screen').css('display') === 'none') { showShopScreen('upgrades'); }
    }
    else if (e.keyCode === 67 && e.altKey) {
        // letter c, show consumables screen if in-game
        if ($('#consumables-screen').css('display') === 'none') { showShopScreen('consumables'); }
    }
    else if (e.keyCode === 97 || e.keyCode === 98 || e.keyCode === 99 || e.keyCode === 100 || e.keyCode === 101 || (e.keyCode > 48 && e.keyCode < 54)) {
        switch (e.keyCode) {
            case 97:
            case 49:
                TANK.consumable.use(0);
                break;
            case 98:
            case 50:
                TANK.consumable.use(1);
                break;
            case 99:
            case 51:
                TANK.consumable.use(2);
                break;
            case 100:
            case 52:
                TANK.consumable.use(3);
                break;
            case 101:
            case 53:
                TANK.consumable.use(4);
                break;
        }
    }
    else if (e.keyCode === 78) {
        UTIL.followNextTank(); // n
    }
    else if (e.keyCode === 70) {
        UTIL.toggleFreeCameraMode(); // f
    }
    else {
        keysDown[e.keyCode] = true;
    }
}

function gameKeyUpEvent(e) { delete keysDown[e.keyCode]; }
function gameMouseMoveEvent(evt) { mousePos = UTIL.getMousePos(canvas, evt); }
function gameMouseDownEvent(e) { if (e.which == 1) { mouseDownLeft = true; } else { mouseDownRight = true; } }
function gameMouseUpEvent(e) { mouseDownLeft = mouseDownRight = false; }
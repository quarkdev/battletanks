### Battletanks HTML5-Canvas Game

local play only, websockets-based multiplayer to come

### Controls

|                                Key                               |     Command    |
|------------------------------------------------------------------|----------------|
|<kbd>&uarr;</kbd> or <kbd>W</kbd>                                 |Accelerate      |
|<kbd>&darr;</kbd> or <kbd>S</kbd>                                 |Decelerate      |
|<kbd>&larr;</kbd> or <kbd>A</kbd>                                 |Turn Left       |
|<kbd>&rarr;</kbd> or <kbd>D</kbd>                                 |Turn Right      |
|Left Mouse Click                                                  |Fire            |
|<kbd>Alt</kbd> + <kbd>U</kbd>                                     |Show Upgrades   |
|<kbd>Alt</kbd> + <kbd>C</kbd>                                     |Show Consumables|
|<kbd>1</kbd> - <kbd>5</kbd> or <kbd>Num 1</kbd> - <kbd>Num 5</kbd>|Use Consumables |

### Interface

The menus and full-screen screens are rendered outside the scaled game stage,
so their text and controls keep their real CSS-pixel size on every display.
The visual language is a dark tactical console: panel-based screens, a header
with one clear back action, and a sticky action bar for the primary action.

- Menu and screen controls are at least 44 x 44 CSS pixels on desktop, and
  48 x 48 or larger on coarse-pointer (touch) devices. Menu rows are 64 px
  tall.
- Layouts collapse to a single column on phones, respect
  `env(safe-area-inset-*)` on notched devices, and scroll internally instead
  of zooming the page.
- Buttons have pressed and `:focus-visible` states and are real `<button>`
  elements, so the screens work with a keyboard (Tab / Shift+Tab, Enter,
  Space) as well as touch.
- The pre-game screen splits into **Tank** and **Map** tabs on narrow
  displays, so picking a map does not mean scrolling past every tank stat.
  The map preview is drawn from the map's destructibles and spawn points, so
  it needs no extra download.
- The wave-break shop uses cards with always-visible descriptions, quantity
  steppers and full-size Buy buttons. Hover-only tooltips are gone.
- Settings saves as soon as a control changes. Volume sliders show their
  value, and the back button stays large.
- In battle, the MOVE stick and consumable bar are real-size controls outside
  the scaled stage. The consumable grid sits at the bottom-right in portrait
  and beside the stick in landscape, so it never covers the ammo counter.

Styling lives in `css/style.css` (game shell and in-battle HUD),
`css/ui.css` (design system and screens), `css/touch.css` (thumb controls and
fullscreen chrome), and `css/editor.css` (map-editor specifics).

### Touch controls

Touch controls are shown automatically on phones/tablets (coarse pointer), and
can be forced on or off under **Settings > Touch Controls**.

| Control | Action |
|---------|--------|
| Left stick (MOVE) | Push in any direction; the tank rotates to face that direction and drives forward. Push farther for more speed. Push the opposite direction to turn around. |
| Battlefield touch | Touch and hold anywhere outside the MOVE stick to aim the turret at that point and fire continuously. Release to stop firing; the turret keeps its last aim point. |
| Pause button (top right) | Pauses the game. |
| Fullscreen button (top right) | Enters/exits fullscreen. |

The MOVE stick is direction-based, not throttle-based: pushing down makes the
tank turn around and drive down, and pushing right makes it turn and drive
right. The battlefield aim works like holding the left mouse button on desktop,
including while the tank is moving.

The game still uses the original 1024x608 canvas scaled to fit the window; the
MOVE stick, consumable bar and the other thumb controls live outside that
scaled stage so they stay finger-sized. Consumable slots are 52 px on touch
screens, and the wave-break shop opens from 48 px buttons next to or above the
stick. On very narrow phones the shop stacks into a vertical rail so it never
overlaps the consumables.

### Fullscreen

The fullscreen button (top right on the main menu and during a battle, plus a
button in **Settings**) requests browser fullscreen. It is hidden on the inner
screens so it never covers their headers. On Android/desktop this hides the
browser chrome; on phones that support it the game also asks for landscape
orientation. The in-game pause and fullscreen buttons use 48 px targets (52 px
on touch screens).

- **Desktop**: Chrome, Edge, Firefox and Safari support the Fullscreen API.
- **Android**: Chrome/Firefox support it.
- **iPad**: Safari 16.4+ supports fullscreen for web content.
- **iPhone**: Safari does not allow fullscreen for normal page elements (only
  video). Use **Share > Add to Home Screen** instead; the game ships
  `manifest.webmanifest` plus Apple web-app metadata so the home-screen app
  opens without browser chrome.

Fullscreen must be triggered by a user gesture (a tap/click); it cannot be
forced on page load. A PWA *install* prompt/`display: fullscreen` also needs
HTTPS (or localhost); the Fullscreen API itself works without HTTPS.

### Offline play (PWA)

The game is installable and playable offline. `sw.js` is a service worker that:

- precaches the app shell (HTML, CSS, JS, JSON blueprints, fonts, icons) while
  installing, so the menu opens with no network at all;
- caches sprites and sounds at runtime, and after the first complete asset load
  hands the worker the list of everything it fetched (`scripts/pwa.js`), which
  fills in anything requested before the worker took control;
- serves pages network-first while online, so HTML changes appear immediately.

**First run:** open the game online once and let the loading bar reach the main
menu. That visit caches everything (roughly 35 MB in Chrome storage, mostly art
and audio). Later launches work offline, including starting and playing a match.

**Installing**

- Android / Chrome / Edge desktop: **Settings > Offline Play > Install App**, or
  the browser's own "Install app" menu entry.
- iPhone/iPad: **Share > Add to Home Screen**. Safari does not show an install
  prompt, so the settings row explains this instead.
- Installation and service workers require a **secure context** (HTTPS or
  `localhost`). The plain-HTTP LAN URL used for phone testing cannot install the
  app or run the worker; fullscreen and the touch controls still work there.

**What still needs a connection:** multiplayer (it talks to the socket.io
server), score submission, and the Hall of Fame list. They now degrade
gracefully instead of hanging: the lobby reports that it cannot connect and the
Hall of Fame shows a message rather than spinning forever.

**Updating:** HTML, CSS, JS and JSON changes are picked up on the next load
(network-first navigation, stale-while-revalidate assets). Sprites and sounds
are cache-first, so bump `CACHE_VERSION` in `sw.js` when replacing those files.

**Fonts** are self-hosted from `fonts/` (Cabin Condensed under the SIL OFL,
Droid Sans Mono under Apache 2.0; licence files are alongside them). The old
Font Awesome CDN icon was replaced with a small CSS spinner.

### Local development server

The game is plain PHP/JS/CSS, so there is no build step. PHP 8+ must be on
`PATH`.

From the repository root, in PowerShell or Command Prompt:

```powershell
.\start-server.cmd
```

The `.cmd` launcher calls `start-server.ps1` with
`-ExecutionPolicy Bypass`, so it also works where PowerShell blocks unsigned
scripts. If your execution policy already allows local scripts, `.\start-server.ps1`
works directly too.

This starts PHP's built-in server in the background on `0.0.0.0:8123`, always
using this repository as the document root (even if launched from another
directory). It prints:

- the local URL (`http://localhost:8123/`)
- the LAN URL to open on a phone
- the PID, log paths, and the exact command to stop it

It writes these git-ignored runtime files:

| File | Purpose |
|------|---------|
| `.server-8123.pid` | PID of the background PHP process for that port |
| `.server-8123.log` | PHP stdout |
| `.server-8123.err.log` | PHP stderr |

Each port gets its own PID/log files, so you can run more than one port at a
time without them interfering.

Stop it with:

```powershell
.\start-server.cmd -Stop
```

The stop command also stops a same-repository PHP server on that port that was
started manually, when no PID file exists. The background server keeps running
after you close the terminal, so use `-Stop` rather than closing the window.

Useful variants:

```powershell
# Run in this window so PHP's log is visible; stop with Ctrl+C
.\start-server.cmd -Foreground

# Use a different port (also needs a matching firewall rule)
.\start-server.cmd -Port 8124
```

The manual equivalent, from the repository root, is:

```powershell
php -S 0.0.0.0:8123 -t .
```

Use an absolute `-t` path or make sure you are actually in this directory;
otherwise PHP serves the wrong folder and every URL returns 404.

**Opening it on a phone**

- The phone and PC must be on the same Wi-Fi network (not cellular or a guest
  network).
- Open the LAN URL printed by the script, for example
  `http://192.168.1.14:8123/` — not `localhost`, which refers to the phone.
- Windows Firewall must allow inbound TCP 8123 for `php.exe`. If no rule exists,
  the script prints the exact elevated PowerShell command to create one.
  Alternatively, run this as Administrator with the `php.exe` path from
  `Get-Command php`:

  ```powershell
  New-NetFirewallRule -DisplayName "BattleTanks dev server (TCP 8123)" `
    -Direction Inbound `
    -Program "C:\path\to\php.exe" `
    -Protocol TCP `
    -LocalPort 8123 `
    -Action Allow `
    -Profile Private,Public
  ```

- The LAN IP is assigned by DHCP and can change after a reboot. Re-run
  `ipconfig` or the server script if the phone URL stops working; a DHCP
  reservation in the router keeps it stable.
- If you change the port or move the repository, update the server command and
  the firewall rule. If PHP is upgraded to a new install folder, update the
  firewall rule's program path.
- Service workers, offline play and PWA installation require a secure context
  (HTTPS or `localhost`), so they are disabled on the plain-HTTP LAN URL. Use
  the deployed HTTPS site, a tunnel, or `localhost` to test them. Fullscreen and
  the touch controls do work over plain HTTP.

### LIVE DEMO

http://battletanks.keela.dev

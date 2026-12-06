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
MOVE stick lives outside that scaled stage so it stays finger-sized.

### Fullscreen

The fullscreen button (top right, and in **Settings**) requests browser
fullscreen. On Android/desktop this hides the browser chrome; on phones that
support it the game also asks for landscape orientation.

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
- Features requiring a secure context (service workers/offline mode, PWA
  installation, camera/microphone) will not work over the plain-HTTP LAN URL.
  Fullscreen and the touch controls do work.

### LIVE DEMO

http://battletanks.keela.dev

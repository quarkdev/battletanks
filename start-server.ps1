<#
.SYNOPSIS
    Starts (or stops) the BattleTanks PHP development server.

.DESCRIPTION
    Serves this repository with PHP's built-in web server on 0.0.0.0 so the
    game can be opened from a phone on the same Wi-Fi.

    By default the server runs in the background and writes:
        .server-<port>.pid       process id
        .server-<port>.log       PHP stdout
        .server-<port>.err.log   PHP stderr

.PARAMETER Port
    TCP port to listen on. Default: 8123.

.PARAMETER BindAddress
    Address to bind. Default: 0.0.0.0 (all IPv4 interfaces, reachable on the LAN).

.PARAMETER Stop
    Stop the server started by this script. If no PID file exists, a PHP process
    serving this repository on the requested port is stopped instead.

.PARAMETER Foreground
    Run PHP in the current window instead of in the background. Stop with Ctrl+C.

.EXAMPLE
    .\start-server.cmd

.EXAMPLE
    .\start-server.cmd -Stop

.EXAMPLE
    .\start-server.cmd -Port 8124 -Foreground
#>

[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$Port = 8123,

    [string]$BindAddress = '0.0.0.0',

    [switch]$Stop,

    [switch]$Foreground
)

$ErrorActionPreference = 'Stop'

$root     = $PSScriptRoot
$pidFile  = Join-Path $root ('.server-{0}.pid' -f $Port)
$outLog   = Join-Path $root ('.server-{0}.log' -f $Port)
$errLog   = Join-Path $root ('.server-{0}.err.log' -f $Port)
$bindPort = '{0}:{1}' -f $BindAddress, $Port

function Get-PhpPath {
    $command = Get-Command php -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }

    $candidates = @(
        'C:\php\php.exe',
        (Join-Path $env:ProgramFiles 'php\php.exe')
    )

    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path $candidate)) { return $candidate }
    }

    $found = Get-ChildItem -Path 'C:\php' -Filter 'php.exe' -Recurse -ErrorAction SilentlyContinue |
             Select-Object -First 1
    if ($found) { return $found.FullName }

    throw "PHP was not found. Install PHP 8+ and make sure 'php' is on PATH."
}

function Get-PortListener {
    param([int]$ListenPort)

    if (-not (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue)) {
        return $null
    }

    return Get-NetTCPConnection -LocalPort $ListenPort -State Listen -ErrorAction SilentlyContinue |
           Select-Object -First 1
}

function Get-ProcessCommandLine {
    param([int]$ProcessId)

    try {
        $info = Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction Stop
        return $info.CommandLine
    }
    catch {
        return $null
    }
}

function Test-OurPhpProcess {
    param(
        [int]$ProcessId,
        [string]$CommandLine
    )

    $process = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    if (-not $process -or $process.ProcessName -ne 'php') { return $false }
    if (-not $CommandLine) { return $false }

    $hasServerFlag = $CommandLine -match '-S\s'
    $hasPort       = $CommandLine -match ('-S\s+"?{0}"?(\s|$)' -f [regex]::Escape($bindPort))
    $hasRoot       = $CommandLine.IndexOf($root, [System.StringComparison]::OrdinalIgnoreCase) -ge 0

    return ($hasServerFlag -and $hasPort -and $hasRoot)
}

function Get-LanAddress {
    if (-not (Get-Command Get-NetIPConfiguration -ErrorAction SilentlyContinue)) {
        return $null
    }

    $config = Get-NetIPConfiguration |
              Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
              Select-Object -First 1

    if ($config) {
        $addresses = @($config.IPv4Address)
        if ($addresses.Count -gt 0) { return $addresses[0].IPAddress }
    }

    return $null
}

function Test-InboundPortRule {
    param([int]$ListenPort)

    if (-not (Get-Command Get-NetFirewallRule -ErrorAction SilentlyContinue)) {
        return $true
    }

    $rules = Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow -ErrorAction SilentlyContinue
    foreach ($rule in $rules) {
        $portFilter = $rule | Get-NetFirewallPortFilter
        if (@($portFilter.LocalPort) -contains "$ListenPort") { return $true }
    }

    return $false
}

function Show-ServerInfo {
    param([string]$PhpPath)

    $lanAddress = Get-LanAddress
    $serverPid  = if (Test-Path $pidFile) { (Get-Content $pidFile -Raw).Trim() } else { $null }

    Write-Host ''
    Write-Host 'BattleTanks dev server is running.' -ForegroundColor Green
    Write-Host ('  Local: http://localhost:{0}/' -f $Port)

    if ($lanAddress) {
        Write-Host ('  LAN:   http://{0}:{1}/  <- open this on your phone' -f $lanAddress, $Port) -ForegroundColor Cyan
    }
    else {
        Write-Host '  LAN:   no default-gateway IPv4 address found; use a reachable LAN address.' -ForegroundColor Yellow
    }

    Write-Host ('  Root:  {0}' -f $root)
    if ($serverPid) { Write-Host ('  PID:   {0}' -f $serverPid) }
    Write-Host ('  Logs:  {0}' -f $outLog)
    Write-Host ('         {0}' -f $errLog)
    Write-Host ('  Stop:  .\start-server.cmd -Stop')

    if (-not (Test-InboundPortRule -ListenPort $Port)) {
        Write-Host ''
        Write-Host ('No inbound firewall rule found for TCP {0}. Phones may be blocked.' -f $Port) -ForegroundColor Yellow
        Write-Host 'Run this in an elevated PowerShell (Run as Administrator):'
        Write-Host ('  New-NetFirewallRule -DisplayName "BattleTanks dev server (TCP {0})" -Direction Inbound -Program "{1}" -Protocol TCP -LocalPort {0} -Action Allow -Profile Private,Public' -f $Port, $PhpPath)
    }
}

# ---------------------------------------------------------------------------
# Stop
# ---------------------------------------------------------------------------
if ($Stop) {
    $serverPid = $null
    $listener = Get-PortListener -ListenPort $Port

    if (Test-Path $pidFile) {
        $rawPid = (Get-Content $pidFile -Raw -ErrorAction SilentlyContinue)
        if ($rawPid -and $rawPid.Trim() -match '^\d+$') {
            $savedPid = [int]$rawPid.Trim()
            $savedProcess = Get-Process -Id $savedPid -ErrorAction SilentlyContinue
            if ($savedProcess -and $savedProcess.ProcessName -eq 'php') {
                $serverPid = $savedPid
            }
            else {
                Write-Host ('PID file points to {0}, which is no longer running; removing it.' -f $savedPid) -ForegroundColor Yellow
                Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
            }
        }
        else {
            Write-Host 'PID file is not valid; removing it.' -ForegroundColor Yellow
            Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
        }
    }

    if ($serverPid) {
        if (-not $listener) {
            Write-Host ('PID {0} is running, but nothing is listening on port {1}.' -f $serverPid, $Port) -ForegroundColor Yellow
            Write-Host 'Not stopping it. If it is serving another port, run this command with that -Port value.'
            exit 1
        }

        if ([int]$listener.OwningProcess -ne $serverPid) {
            Write-Host ('Port {0} is owned by PID {1}, but the PID file says {2}.' -f $Port, $listener.OwningProcess, $serverPid) -ForegroundColor Yellow
            Write-Host 'Not stopping either process. Check the port and PID file.'
            exit 1
        }
    }
    else {
        # No usable PID file (for example, the server was started manually).
        # Only stop it automatically when it is clearly this repository's PHP
        # server and it is listening on the requested port.
        if ($listener) {
            $candidatePid = [int]$listener.OwningProcess
            $commandLine = Get-ProcessCommandLine -ProcessId $candidatePid
            if (Test-OurPhpProcess -ProcessId $candidatePid -CommandLine $commandLine) {
                $serverPid = $candidatePid
            }
            else {
                Write-Host ('Port {0} is in use by PID {1}, but it does not look like this repository''s PHP server.' -f $Port, $candidatePid) -ForegroundColor Yellow
                Write-Host 'Not stopping it automatically.'
                exit 1
            }
        }
    }

    if (-not $serverPid) {
        Write-Host ('BattleTanks dev server is not running on port {0}.' -f $Port)
        exit 0
    }

    $process = Get-Process -Id $serverPid -ErrorAction SilentlyContinue
    if ($process -and $process.ProcessName -eq 'php') {
        Stop-Process -Id $serverPid -Force
        Start-Sleep -Milliseconds 400
        Write-Host ('Stopped BattleTanks dev server on port {0} (PID {1}).' -f $Port, $serverPid) -ForegroundColor Green
    }
    else {
        Write-Host ('PID {0} is not a running PHP process; removing the stale PID file.' -f $serverPid) -ForegroundColor Yellow
    }

    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    exit 0
}

# ---------------------------------------------------------------------------
# Start
# ---------------------------------------------------------------------------
$phpPath = Get-PhpPath

# If a stale PID file exists, clean it up before deciding whether to start.
if (Test-Path $pidFile) {
    $rawPid = (Get-Content $pidFile -Raw -ErrorAction SilentlyContinue)
    if ($rawPid -and $rawPid.Trim() -match '^\d+$') {
        $oldPid = [int]$rawPid.Trim()
        $oldProcess = Get-Process -Id $oldPid -ErrorAction SilentlyContinue
        $oldListener = Get-PortListener -ListenPort $Port
        if ($oldProcess -and $oldProcess.ProcessName -eq 'php' -and $oldListener -and $oldListener.OwningProcess -eq $oldPid) {
            Show-ServerInfo -PhpPath $phpPath
            exit 0
        }
    }

    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

$listener = Get-PortListener -ListenPort $Port
if ($listener) {
    $existingPid = [int]$listener.OwningProcess
    $commandLine = Get-ProcessCommandLine -ProcessId $existingPid
    $existingProcess = Get-Process -Id $existingPid -ErrorAction SilentlyContinue

    if (Test-OurPhpProcess -ProcessId $existingPid -CommandLine $commandLine) {
        # Adopt a server that was started manually with the same command.
        Set-Content -Path $pidFile -Value $existingPid -Encoding ASCII
        Show-ServerInfo -PhpPath $phpPath
        exit 0
    }

    $name = if ($existingProcess) { $existingProcess.ProcessName } else { 'unknown' }
    Write-Host ('Port {0} is already in use by {1} (PID {2}).' -f $Port, $name, $existingPid) -ForegroundColor Red
    Write-Host 'Stop that process or choose a different port with -Port.'
    exit 1
}

$argumentLine = '-S "{0}" -t "{1}"' -f $bindPort, $root

if ($Foreground) {
    Show-ServerInfo -PhpPath $phpPath
    Write-Host 'Running in the foreground; press Ctrl+C to stop.' -ForegroundColor Yellow
    Write-Host ''
    & $phpPath -S $bindPort -t $root
    exit $LASTEXITCODE
}

$startArgs = @{
    FilePath               = $phpPath
    ArgumentList           = $argumentLine
    WorkingDirectory       = $root
    PassThru               = $true
    RedirectStandardOutput = $outLog
    RedirectStandardError  = $errLog
}

# WindowStyle is only available on Windows.
if ($env:OS -eq 'Windows_NT') {
    $startArgs['WindowStyle'] = 'Hidden'
}

$serverProcess = Start-Process @startArgs
Set-Content -Path $pidFile -Value $serverProcess.Id -Encoding ASCII
Start-Sleep -Milliseconds 900

if ($serverProcess.HasExited) {
    Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
    Write-Host ('PHP exited immediately (exit code {0}).' -f $serverProcess.ExitCode) -ForegroundColor Red
    if (Test-Path $errLog) {
        Write-Host 'Last lines from .server.err.log:'
        Get-Content $errLog -Tail 15
    }
    exit 1
}

$listener = Get-PortListener -ListenPort $Port
if (-not $listener) {
    Write-Host ('The PHP process started (PID {0}) but nothing is listening on port {1}.' -f $serverProcess.Id, $Port) -ForegroundColor Red
    Write-Host 'Check .server.err.log for details.'
    exit 1
}

Show-ServerInfo -PhpPath $phpPath
exit 0

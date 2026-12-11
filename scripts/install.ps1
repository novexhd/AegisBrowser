#Requires -Version 5.1
<#
  Aegis - Installation fuer Windows
  ------------------------------------------------------------
  Legt ein eigenes Profil an, kopiert userChrome.css und user.js,
  oeffnet die Erweiterung zur Installation und legt eine Verknuepfung an.

  Das normale Firefox-Profil wird nicht angefasst.
  Ausfuehren:  powershell -ExecutionPolicy Bypass -File scripts\install.ps1
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [string]$FirefoxPath = "",
  [switch]$SkipExtension
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

function Write-Step($text) { Write-Host "`n== $text" -ForegroundColor Cyan }
function Write-Ok($text) { Write-Host "   OK: $text" -ForegroundColor Green }

function Find-Firefox {
  $candidates = @()
  if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles "Mozilla Firefox\firefox.exe") }
  if (${env:ProgramFiles(x86)}) { $candidates += (Join-Path ${env:ProgramFiles(x86)} "Mozilla Firefox\firefox.exe") }
  if ($env:LOCALAPPDATA) { $candidates += (Join-Path $env:LOCALAPPDATA "Mozilla Firefox\firefox.exe") }

  foreach ($path in $candidates) {
    if ($path -and (Test-Path $path)) { return (Resolve-Path $path).Path }
  }

  # Registry als zweite Quelle.
  foreach ($base in @("HKLM:\SOFTWARE\Mozilla\Mozilla Firefox", "HKLM:\SOFTWARE\WOW6432Node\Mozilla\Mozilla Firefox")) {
    $item = Get-ItemProperty $base -ErrorAction SilentlyContinue
    if (-not ($item -and $item.CurrentVersion)) { continue }
    $main = Get-ItemProperty (Join-Path $base ($item.CurrentVersion + "\Main")) -ErrorAction SilentlyContinue
    if ($main -and $main.InstallDirectory) {
      $bin = Join-Path $main.InstallDirectory "firefox.exe"
      if (Test-Path $bin) { return (Resolve-Path $bin).Path }
    }
  }

  throw "Firefox wurde nicht gefunden. Bitte -FirefoxPath angeben."
}

Write-Step "Firefox suchen"
if (-not $FirefoxPath) { $FirefoxPath = Find-Firefox }
if (-not (Test-Path $FirefoxPath)) { throw "Firefox fehlt: $FirefoxPath" }
Write-Ok $FirefoxPath

Write-Step "Laufendes Firefox pruefen"
$running = Get-Process firefox -ErrorAction SilentlyContinue
if ($running) {
  throw "Firefox laeuft. Bitte alle Firefox-Fenster schliessen und erneut starten."
}
Write-Ok "Firefox ist geschlossen"

Write-Step "Profil anlegen"
Write-Host "   Ziel: $ProfileDir"
if (-not (Test-Path $ProfileDir)) {
  # Firefox trennt Name und Pfad am ersten Leerzeichen.
  & $FirefoxPath -CreateProfile ("aegis " + $ProfileDir) | Out-Null
  Start-Sleep -Seconds 2
}
if (-not (Test-Path $ProfileDir)) {
  New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null
}
Write-Ok "Profil ist da"

Write-Step "Oberflaeche und Einstellungen kopieren"
Copy-Item -Path (Join-Path $root "profile\*") -Destination $ProfileDir -Recurse -Force
Write-Ok "chrome\ und user.js kopiert"

$prefs = Join-Path $ProfileDir "prefs.js"
if (Test-Path $prefs) {
  Write-Host "   Hinweis: prefs.js existiert bereits. user.js hat Vorrang." -ForegroundColor Yellow
}

Write-Step "Erweiterung"
if ($SkipExtension) {
  Write-Host "   Uebersprungen (-SkipExtension)."
} else {
  $xpi = Get-ChildItem (Join-Path $root "dist") -Filter "aegis-*.xpi" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1

  if ($xpi) {
    Write-Host "   Oeffne $($xpi.Name) in Firefox. Bitte im Dialog auf 'Hinzufuegen' klicken."
    Write-Host "   Hinweis: In Firefox Release muss die Datei signiert sein." -ForegroundColor Yellow
    $arguments = "-no-remote -profile `"$ProfileDir`" `"$($xpi.FullName)`""
    Start-Process -FilePath $FirefoxPath -ArgumentList $arguments
    Start-Sleep -Seconds 3
  } else {
    Write-Host "   Keine XPI in dist\. Erst scripts\build-xpi.ps1 ausfuehren." -ForegroundColor Yellow
  }
}

Write-Step "Verknuepfung"
$shortcutPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "Aegis.lnk"
$iconPath = Join-Path $root "assets\aegis.ico"
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $FirefoxPath
$shortcut.Arguments = "-no-remote -profile `"$ProfileDir`""
$shortcut.WorkingDirectory = Split-Path $FirefoxPath
$shortcut.IconLocation = $iconPath
$shortcut.Description = "Aegis Browser"
$shortcut.Save()
Write-Ok "Desktop\Aegis.lnk"

Write-Host @"

Fertig. Naechste Schritte:
  1. Aegis ueber die Verknuepfung starten.
  2. Rechtsklick auf das Taskleisten-Symbol -> An Taskleiste anheften.
     Windows 11 erlaubt das Anheften nur von Hand.
  3. about:config pruefen: aegis.sidebar.overlay muss true sein.
  4. In Aegis: Einstellungen -> Server-Adresse eintragen.
  5. Dein normales Firefox-Profil bleibt unveraendert.

Sicherung vor Updates:
  powershell -ExecutionPolicy Bypass -File scripts\pre-update-backup.ps1
"@ -ForegroundColor Gray

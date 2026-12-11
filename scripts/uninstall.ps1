#Requires -Version 5.1
<#
  Aegis - Deinstallation fuer Windows
  ------------------------------------------------------------
  Entfernt das Aegis-Profil und die Verknuepfung auf dem Desktop.
  Das normale Firefox-Profil und die Firefox-Programmdateien bleiben.
  Sicherungen in %USERPROFILE%\Aegis-Backups bleiben absichtlich liegen.

  Ausfuehren: Uninstall.bat
  Direkt:     powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1

  Parameter:
    -ProfileDir  Zielprofil, Standard %LOCALAPPDATA%\Aegis\profile
    -Force       ohne Rueckfrage
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [switch]$Force
)

$ErrorActionPreference = "Stop"
$ProfileDir = [System.IO.Path]::GetFullPath($ProfileDir).TrimEnd('\')
$installRoot = Split-Path -Parent $ProfileDir

function Write-Step($text) { Write-Host ("`n== " + $text) -ForegroundColor Cyan }
function Write-Ok($text) { Write-Host ("   OK: " + $text) -ForegroundColor Green }
function Write-Warn($text) { Write-Host ("   Hinweis: " + $text) -ForegroundColor Yellow }

function Stop-Aegis([string]$profile) {
  $procs = @()
  try {
    $procs = @(Get-CimInstance Win32_Process -Filter "Name='firefox.exe'" -ErrorAction Stop |
      Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($profile, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 })
  } catch { }

  if ($procs.Count -gt 0) {
    Write-Warn ("Aegis laeuft ({0} Prozess(e)). Wird geschlossen." -f $procs.Count)
    foreach ($p in $procs) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 2
  }
}

Write-Host "Aegis Browser - Deinstallation" -ForegroundColor Cyan

$hasProfile = Test-Path $ProfileDir
$hasRoot = Test-Path $installRoot
if (-not $hasProfile -and -not $hasRoot) {
  Write-Host "Aegis ist auf diesem PC nicht installiert."
  Write-Host ("Profil: " + $ProfileDir)
  exit 0
}

if (-not $Force) {
  Write-Host ""
  Write-Host "Entfernt werden:"
  Write-Host ("  Profil:       " + $ProfileDir)
  Write-Host "  Verknuepfung: Desktop\Aegis.lnk"
  Write-Host ""
  Write-Host "Dein normales Firefox-Profil und die Firefox-Programmdateien bleiben."
  $answer = Read-Host "Wirklich entfernen? (J/N)"
  if ($answer -notmatch '^(?i)j') { Write-Host "Abgebrochen."; exit 1 }
}

Write-Step "Aegis schliessen"
Stop-Aegis $ProfileDir
Write-Ok "Kein Aegis-Fenster mehr offen"

Write-Step "Verknuepfung entfernen"
$shortcutPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "Aegis.lnk"
if (Test-Path $shortcutPath) {
  $remove = $true
  try {
    $shell = New-Object -ComObject WScript.Shell
    $sc = $shell.CreateShortcut($shortcutPath)
    if ($sc.Arguments -and $sc.Arguments.IndexOf($ProfileDir, [System.StringComparison]::OrdinalIgnoreCase) -lt 0) { $remove = $false }
  } catch { }
  if ($remove) {
    Remove-Item $shortcutPath -Force
    Write-Ok "Desktop\Aegis.lnk entfernt"
  } else {
    Write-Warn "Desktop\Aegis.lnk zeigt auf ein anderes Profil. Nicht geloescht."
  }
} else {
  Write-Host "   Keine Verknuepfung gefunden."
}

Write-Step "Profil entfernen"
$fullRoot = [System.IO.Path]::GetFullPath($installRoot).TrimEnd('\')
$forbidden = @()
foreach ($p in @($env:LOCALAPPDATA, $env:USERPROFILE, $env:WINDIR, $env:ProgramFiles, ${env:ProgramFiles(x86)})) {
  if ($p) { $forbidden += ([System.IO.Path]::GetFullPath($p)).TrimEnd('\') }
}
$usersRoot = Split-Path $env:USERPROFILE -Parent
if ($usersRoot) { $forbidden += ([System.IO.Path]::GetFullPath($usersRoot)).TrimEnd('\') }
$safe = (-not ($fullRoot -match '^[A-Za-z]:$')) -and ($forbidden -notcontains $fullRoot)

if ($safe -and (Test-Path $fullRoot)) {
  Remove-Item $fullRoot -Recurse -Force
  Write-Ok ("Entfernt: " + $fullRoot)
} elseif (Test-Path $ProfileDir) {
  Remove-Item $ProfileDir -Recurse -Force
  Write-Ok ("Entfernt: " + $ProfileDir)
}

$backupDir = Join-Path $env:USERPROFILE "Aegis-Backups"
if (Test-Path $backupDir) {
  Write-Host ""
  Write-Host ("Sicherungen bleiben erhalten: " + $backupDir) -ForegroundColor Yellow
  Write-Host "Du kannst den Ordner loeschen, wenn du sie nicht mehr brauchst."
}

Write-Step "Fertig"
Write-Host "Aegis ist entfernt."
Write-Host "Dein normales Firefox-Profil wurde nicht angefasst."
Write-Host "Der Projektordner bleibt. Du kannst ihn jetzt loeschen."
Write-Host "Falls Aegis an der Taskleiste haengt: dort mit Rechtsklick loesen."

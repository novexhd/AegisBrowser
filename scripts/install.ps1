#Requires -Version 5.1
<#
  Aegis - Installation und Update fuer Windows
  ------------------------------------------------------------
  Sucht Firefox, legt ein eigenes Profil an, kopiert die Oberflaeche,
  installiert die Erweiterung und legt eine Verknuepfung an.
  Das normale Firefox-Profil wird nicht angefasst.

  Ausfuehren: Install.bat
  Direkt:     powershell -ExecutionPolicy Bypass -File scripts\install.ps1

  Parameter (normalerweise nicht noetig):
    -ProfileDir   Zielprofil, Standard %LOCALAPPDATA%\Aegis\profile
    -FirefoxPath  firefox.exe, falls die Suche fehlschlaegt
    -SkipExtension, -NoShortcut, -NoLaunch, -NoBackup
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [string]$FirefoxPath = "",
  [string]$BackupDest = (Join-Path $env:USERPROFILE "Aegis-Backups"),
  [switch]$SkipExtension,
  [switch]$NoShortcut,
  [switch]$NoLaunch,
  [switch]$NoBackup
)

$ErrorActionPreference = "Stop"
$ProfileDir = [System.IO.Path]::GetFullPath($ProfileDir).TrimEnd('\')
$root = Split-Path -Parent $PSScriptRoot
$installRoot = Split-Path -Parent $ProfileDir
$markerPath = Join-Path $installRoot "install.json"

function Write-Step($text) { Write-Host ("`n== " + $text) -ForegroundColor Cyan }
function Write-Ok($text) { Write-Host ("   OK: " + $text) -ForegroundColor Green }
function Write-Warn($text) { Write-Host ("   Hinweis: " + $text) -ForegroundColor Yellow }

function Find-Firefox {
  $candidates = @()
  foreach ($base in @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA)) {
    if (-not $base) { continue }
    $candidates += (Join-Path $base "Mozilla Firefox\firefox.exe")
    $candidates += (Join-Path $base "Firefox Developer Edition\firefox.exe")
    $candidates += (Join-Path $base "Firefox Nightly\firefox.exe")
  }

  foreach ($path in $candidates) {
    if ($path -and (Test-Path $path)) { return (Resolve-Path $path).Path }
  }

  # Registry als zweite Quelle.
  foreach ($name in @("Mozilla Firefox", "Firefox Developer Edition", "Firefox Nightly")) {
    foreach ($base in @("HKLM:\SOFTWARE\$name", "HKLM:\SOFTWARE\WOW6432Node\$name", "HKCU:\SOFTWARE\$name")) {
      $item = Get-ItemProperty $base -ErrorAction SilentlyContinue
      if (-not ($item -and $item.CurrentVersion)) { continue }
      $main = Get-ItemProperty (Join-Path $base ($item.CurrentVersion + "\Main")) -ErrorAction SilentlyContinue
      if ($main -and $main.InstallDirectory) {
        $bin = Join-Path $main.InstallDirectory "firefox.exe"
        if (Test-Path $bin) { return (Resolve-Path $bin).Path }
      }
    }
  }

  $cmd = Get-Command firefox.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}

function Get-FirefoxInfo([string]$path) {
  $vi = (Get-Item $path).VersionInfo
  $name = $vi.ProductName
  $version = $vi.ProductVersion

  $ini = Join-Path (Split-Path $path) "application.ini"
  if (Test-Path $ini) {
    foreach ($line in Get-Content $ini) {
      if ($line -match '^Name=(.+)$') { $name = $Matches[1].Trim() }
      if ($line -match '^Version=(.+)$') { $version = $Matches[1].Trim() }
    }
  }

  $dev = ($name -match "Developer Edition") -or ($path -match "Developer Edition")
  $nightly = ($name -match "Nightly") -or ($path -match "Nightly")
  $esr = ($version -match "esr") -or ($name -match "ESR")

  return [pscustomobject]@{
    Path = $path
    Name = $name
    Version = $version
    CanUnsigned = ($dev -or $nightly -or $esr)
  }
}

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

function Test-SignedXpi([string]$path) {
  try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead($path)
    try {
      foreach ($entry in $zip.Entries) {
        if ($entry.FullName -match '^META-INF/(mozilla\.rsa|cose\.sig)$') { return $true }
      }
      return $false
    } finally { $zip.Dispose() }
  } catch { return $false }
}

function Get-Xpi([string]$version) {
  $dist = Join-Path $root "dist"
  if (-not (Test-Path $dist)) { New-Item -ItemType Directory -Path $dist -Force | Out-Null }

  $pattern = "aegis-" + $version + "*.xpi"
  $list = @(Get-ChildItem $dist -Filter $pattern -File -ErrorAction SilentlyContinue)
  if ($list.Count -eq 0) {
    Write-Host "   Keine passende XPI gefunden. Baue sie jetzt ..."
    & (Join-Path $PSScriptRoot "build-xpi.ps1") | Out-Host
    $list = @(Get-ChildItem $dist -Filter $pattern -File -ErrorAction SilentlyContinue)
  }
  if ($list.Count -eq 0) {
    # Notfall: eine anders benannte XPI im Ordner.
    $list = @(Get-ChildItem $dist -Filter "aegis-*.xpi" -File -ErrorAction SilentlyContinue)
  }
  if ($list.Count -eq 0) { throw "Die Erweiterung konnte nicht gebaut werden." }

  $signed = @($list | Where-Object { Test-SignedXpi $_.FullName } | Sort-Object LastWriteTime -Descending)
  $any = @($list | Sort-Object LastWriteTime -Descending)

  $signedFile = $null
  if ($signed.Count -gt 0) { $signedFile = $signed[0] }
  return [pscustomobject]@{ Signed = $signedFile; Any = $any[0] }
}

# ---------- Start ----------

Write-Host "Aegis Browser - Installation und Update" -ForegroundColor Cyan
Write-Host "Projekt: $root"

$manifestPath = Join-Path $root "extension\manifest.json"
if (-not (Test-Path $manifestPath)) { throw "extension\manifest.json fehlt. Liegt der komplette Ordner vor?" }
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$version = $manifest.version

$old = $null
if (Test-Path $markerPath) {
  try { $old = Get-Content $markerPath -Raw | ConvertFrom-Json } catch { $old = $null }
}

Write-Step "Firefox suchen"
if (-not $FirefoxPath) { $FirefoxPath = Find-Firefox }
if (-not $FirefoxPath) { throw "Firefox wurde nicht gefunden. Bitte Firefox installieren oder -FirefoxPath angeben." }
if (-not (Test-Path $FirefoxPath)) { throw "Firefox fehlt: $FirefoxPath" }
$info = Get-FirefoxInfo $FirefoxPath
Write-Ok ("{0} ({1})" -f $info.Path, $info.Version)
if ($old -and $old.version) { Write-Host ("   Installierte Aegis-Version: " + $old.version) }

Write-Step "Aegis schliessen"
Stop-Aegis $ProfileDir
Write-Ok "Kein Aegis-Fenster mehr offen"

if ($old -and $old.version -and $old.version -ne $version) {
  Write-Host ("   Update: " + $old.version + " -> " + $version)
}

$hasData = (Test-Path (Join-Path $ProfileDir "prefs.js")) -or (Test-Path (Join-Path $ProfileDir "places.sqlite"))
if (($hasData -or (Test-Path $markerPath)) -and -not $NoBackup) {
  Write-Step "Sicherung vor dem Update"
  & (Join-Path $PSScriptRoot "backup.ps1") -ProfileDir $ProfileDir -Dest $BackupDest -Reason ("vor Aegis " + $version)
  Write-Ok ("Sicherung in " + $BackupDest)
}

Write-Step "Profil und Oberflaeche kopieren"
New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null
Copy-Item -Path (Join-Path $root "profile\*") -Destination $ProfileDir -Recurse -Force
Write-Ok ("Profil: " + $ProfileDir)

Write-Step "Erweiterung"
$extState = "uebersprungen"
$opened = $false
if ($SkipExtension) {
  Write-Host "   Uebersprungen (-SkipExtension)."
} else {
  $xpi = Get-Xpi $version
  if ($xpi.Signed) {
    Write-Ok ("Signierte XPI: " + $xpi.Signed.Name)
    $extDir = Join-Path $ProfileDir "extensions"
    New-Item -ItemType Directory -Path $extDir -Force | Out-Null
    Get-ChildItem $extDir -Filter "aegis@novexhd.local*" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    Copy-Item $xpi.Signed.FullName (Join-Path $extDir "aegis@novexhd.local.xpi") -Force
    $extState = "signiert"
    Write-Ok "Wird beim naechsten Start automatisch geladen"
  } elseif ($info.CanUnsigned) {
    Write-Warn ("Unsigned, aber " + $info.Name + " erlaubt das dauerhaft.")
    $extDir = Join-Path $ProfileDir "extensions"
    New-Item -ItemType Directory -Path $extDir -Force | Out-Null
    Get-ChildItem $extDir -Filter "aegis@novexhd.local*" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    Copy-Item $xpi.Any.FullName (Join-Path $extDir "aegis@novexhd.local.xpi") -Force
    Add-Content -Path (Join-Path $ProfileDir "user.js") -Value 'user_pref("xpinstall.signatures.required", false);' -Encoding ASCII
    $extState = "unsigniert (Dev/ESR)"
    Write-Ok "Wird beim naechsten Start automatisch geladen"
  } else {
    New-Item -ItemType Directory -Path $installRoot -Force | Out-Null
    $temporary = Join-Path $installRoot ("aegis-" + $version + ".xpi")
    Copy-Item $xpi.Any.FullName $temporary -Force
    $extState = "temporaer (Release)"
    Write-Warn "Firefox Release laedt unsignierte Erweiterungen nicht dauerhaft."
    Write-Host "   Fuer diese Sitzung:"
    Write-Host "   1. In Firefox: about:debugging -> Dieser Firefox"
    Write-Host "   2. 'Temporaere Erweiterung laden'"
    Write-Host ("   3. Datei: " + $temporary)
    Write-Host "   Dauerhaft: docs\SIGNIEREN.md (kostenlos, einmal signieren)."
    if (Test-Path (Join-Path $ProfileDir "extensions\aegis@novexhd.local.xpi")) {
      Write-Warn "Im Profil liegt noch eine alte signierte XPI. Sie bleibt aktiv, bis die neue signiert ist."
    }
    if (-not $NoLaunch) {
      Start-Process -FilePath $info.Path -ArgumentList ('-no-remote -profile "' + $ProfileDir + '" about:debugging#/runtime/this-firefox')
      Start-Sleep -Seconds 2
      Start-Process explorer.exe -ArgumentList ('/select,"' + $temporary + '"')
      $opened = $true
    }
  }
}

if (-not $NoShortcut) {
  Write-Step "Verknuepfung"
  $shortcutPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "Aegis.lnk"
  $shell = New-Object -ComObject WScript.Shell
  $sc = $shell.CreateShortcut($shortcutPath)
  $sc.TargetPath = $info.Path
  $sc.Arguments = '-no-remote -profile "' + $ProfileDir + '"'
  $sc.WorkingDirectory = Split-Path $info.Path
  $sc.IconLocation = (Join-Path $root "assets\aegis.ico") + ",0"
  $sc.Description = "Aegis Browser"
  $sc.Save()
  Write-Ok "Desktop\Aegis.lnk"
}

New-Item -ItemType Directory -Path $installRoot -Force | Out-Null
$data = [ordered]@{
  product = "Aegis Browser"
  version = $version
  installedAt = (Get-Date).ToString("s")
  profileDir = $ProfileDir
  firefox = $info.Path
  firefoxVersion = $info.Version
  extension = $extState
}
$data | ConvertTo-Json | Set-Content -Path $markerPath -Encoding UTF8

Write-Step "Fertig"
Write-Host ("   Aegis:       " + $version)
Write-Host ("   Profil:      " + $ProfileDir)
Write-Host ("   Firefox:     " + $info.Path)
Write-Host ("   Erweiterung: " + $extState)
Write-Host ""
Write-Host "Dein normales Firefox-Profil wurde nicht angefasst."
Write-Host "Entfernen: Uninstall.bat"

if (-not $NoLaunch -and -not $opened) {
  $answer = Read-Host "Aegis jetzt starten? (J/N)"
  if ($answer -match '^(?i)j') {
    Start-Process -FilePath $info.Path -ArgumentList ('-no-remote -profile "' + $ProfileDir + '"')
  }
}

#Requires -Version 5.1
<#
  Aegis - Installation und Update fuer Windows
  ------------------------------------------------------------
  Legt ein eigenes Profil an, kopiert die Oberflaeche, richtet die
  Erweiterung dauerhaft ein und legt Verknuepfungen fuer Desktop,
  Startmenue und Autostart an.

  Fuer unsignierte Erweiterungen richtet Aegis einen eigenen
  Browserlauf ein (Firefox Developer Edition, ca. 100 MB). Der
  normale Firefox bleibt unangetastet.

  Ausfuehren: Install.bat
  Direkt:     powershell -ExecutionPolicy Bypass -File scripts\install.ps1

  Parameter (normalerweise nicht noetig):
    -ProfileDir    Zielprofil, Standard %LOCALAPPDATA%\Aegis\profile
    -FirefoxPath   firefox.exe, falls die Suche fehlschlaegt
    -SkipExtension, -NoShortcut, -NoAutostart, -NoLaunch, -NoBackup, -NoRuntime
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [string]$FirefoxPath = "",
  [string]$BackupDest = (Join-Path $env:USERPROFILE "Aegis-Backups"),
  [switch]$SkipExtension,
  [switch]$NoShortcut,
  [switch]$NoAutostart,
  [switch]$NoLaunch,
  [switch]$NoBackup,
  [switch]$NoRuntime
)

$ErrorActionPreference = "Stop"
$ProfileDir = [System.IO.Path]::GetFullPath($ProfileDir).TrimEnd('\')
$root = Split-Path -Parent $PSScriptRoot
$installRoot = Split-Path -Parent $ProfileDir
$markerPath = Join-Path $installRoot "install.json"
$runtimeDir = Join-Path $installRoot "browser"
$runtimeExe = Join-Path $runtimeDir "firefox.exe"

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
  if ($list.Count -eq 0) { $list = @(Get-ChildItem $dist -Filter "aegis-*.xpi" -File -ErrorAction SilentlyContinue) }
  if ($list.Count -eq 0) { throw "Die Erweiterung konnte nicht gebaut werden." }

  $signed = @($list | Where-Object { Test-SignedXpi $_.FullName } | Sort-Object LastWriteTime -Descending)
  $any = @($list | Sort-Object LastWriteTime -Descending)

  $signedFile = $null
  if ($signed.Count -gt 0) { $signedFile = $signed[0] }
  return [pscustomobject]@{ Signed = $signedFile; Any = $any[0] }
}

function Find-SevenZip {
  $bases = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, (Join-Path $env:LOCALAPPDATA "Programs"))
  foreach ($base in $bases) {
    if (-not $base) { continue }
    $candidate = Join-Path $base "7-Zip\7z.exe"
    if (Test-Path $candidate) { return (Resolve-Path $candidate).Path }
  }
  $cmd = Get-Command 7z.exe -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  return $null
}

function Get-RuntimeInfo {
  if (-not (Test-Path $runtimeExe)) { return $null }
  $info = Get-FirefoxInfo $runtimeExe
  $info.CanUnsigned = $true
  return $info
}

function Set-RuntimeBranding([string]$target) {
  $exe = Join-Path $target "firefox.exe"
  $icon = Join-Path $root "assets\aegis.ico"
  if (-not (Test-Path $icon)) { return }

  $tool = Join-Path $env:TEMP "rcedit-x64.exe"
  if (-not (Test-Path $tool)) {
    & curl.exe -L --fail --silent --show-error -o $tool "https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe"
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $tool)) { throw "rcedit konnte nicht geladen werden." }
  }

  & $tool $exe --set-icon $icon --set-version-string FileDescription "Aegis Browser" --set-version-string ProductName "Aegis Browser" --set-version-string CompanyName "Aegis" --set-version-string LegalCopyright "Aegis, MPL-2.0" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Der Browserlauf konnte nicht umbenannt werden." }
}

function Install-Runtime([string]$target) {
  $url = "https://download.mozilla.org/?product=firefox-devedition-latest-ssl&os=win64&lang=de"
  $setup = Join-Path $env:TEMP "aegis-devedition-setup.exe"
  if (Test-Path $setup) { Remove-Item $setup -Force -ErrorAction SilentlyContinue }

  Write-Host "   Lade Firefox Developer Edition (ca. 100 MB) ..."
  & curl.exe -L --fail --progress-bar -o $setup $url
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $setup)) { throw "Der Download ist fehlgeschlagen. Bitte Internetverbindung pruefen." }
  if ((Get-Item $setup).Length -lt 50MB) { throw "Die heruntergeladene Datei ist zu klein." }

  $seven = Find-SevenZip
  if (-not $seven) { throw "7-Zip wurde nicht gefunden. Bitte 7-Zip installieren oder eine signierte XPI verwenden." }

  $tempDir = Join-Path $env:TEMP ("aegis-de-" + [guid]::NewGuid().ToString("N"))
  Write-Host "   Entpacke den Browserlauf ..."
  & $seven x $setup ("-o" + $tempDir) -y | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Entpacken mit 7-Zip ist fehlgeschlagen." }

  $core = Join-Path $tempDir "core"
  if (-not (Test-Path (Join-Path $core "firefox.exe"))) { throw "Der Browserlauf wurde im Paket nicht gefunden." }

  if (Test-Path $target) { Remove-Item $target -Recurse -Force }
  New-Item -ItemType Directory -Path $target -Force | Out-Null
  Copy-Item (Join-Path $core "*") $target -Recurse -Force

  try { Set-RuntimeBranding $target } catch { Write-Warn $_.Exception.Message; Write-Host "   Der Browser startet trotzdem." }

  $version = "unbekannt"
  $ini = Join-Path $target "application.ini"
  if (Test-Path $ini) {
    foreach ($line in Get-Content $ini) { if ($line -match '^Version=(.+)$') { $version = $Matches[1].Trim() } }
  }
  $marker = [ordered]@{
    product = "Aegis Browserlauf"
    browser = "Firefox Developer Edition"
    version = $version
    unsigned = $true
    installedAt = (Get-Date).ToString("s")
  }
  $marker | ConvertTo-Json | Set-Content -Path (Join-Path $target "runtime.json") -Encoding UTF8

  Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item $setup -Force -ErrorAction SilentlyContinue
}

function Set-ShortcutAppId([string]$path, [string]$appId) {
  # Eigene Kennung in der Verknuepfung. Windows zeigt Aegis dann als
  # eigenen Eintrag in der Taskleiste und nicht als Firefox.
  if (-not ("AegisShortcut" -as [type])) {
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyStore {
  uint GetCount(out uint cProps);
  uint GetAt(uint iProp, out PROPERTYKEY pkey);
  uint GetValue(ref PROPERTYKEY key, out PROPVARIANT pv);
  uint SetValue(ref PROPERTYKEY key, ref PROPVARIANT pv);
  uint Commit();
}
[StructLayout(LayoutKind.Sequential, Pack = 4)]
struct PROPERTYKEY { public Guid fmtid; public uint pid; }
[StructLayout(LayoutKind.Explicit)]
struct PROPVARIANT {
  [FieldOffset(0)] public ushort vt;
  [FieldOffset(8)] public IntPtr p;
}
public static class AegisShortcut {
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHGetPropertyStoreFromParsingName(string path, IntPtr bag, int flags, ref Guid riid,
      [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
  public static void SetAppId(string path, string appId) {
    Guid iid = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99");
    IPropertyStore store;
    SHGetPropertyStoreFromParsingName(path, IntPtr.Zero, 2, ref iid, out store);
    PROPERTYKEY key = new PROPERTYKEY();
    key.fmtid = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3");
    key.pid = 5;
    PROPVARIANT pv = new PROPVARIANT();
    pv.vt = 31;
    pv.p = Marshal.StringToCoTaskMemUni(appId);
    store.SetValue(ref key, ref pv);
    store.Commit();
    Marshal.FreeCoTaskMem(pv.p);
    Marshal.ReleaseComObject(store);
  }
}
"@
  }
  try { [AegisShortcut]::SetAppId($path, $appId) } catch { }
}

function New-AegisShortcut([string]$path, $browser) {
  $shell = New-Object -ComObject WScript.Shell
  $sc = $shell.CreateShortcut($path)
  $sc.TargetPath = $browser.Path
  $sc.Arguments = '-no-remote -profile "' + $ProfileDir + '"'
  $sc.WorkingDirectory = Split-Path $browser.Path
  $sc.IconLocation = (Join-Path $installRoot "aegis.ico") + ",0"
  $sc.Description = "Aegis Browser"
  $sc.Save()
  Set-ShortcutAppId $path "Aegis.Browser"
}

function Remove-AegisShortcut([string]$path) {
  if (-not (Test-Path $path)) { return }
  $remove = $true
  try {
    $shell = New-Object -ComObject WScript.Shell
    $sc = $shell.CreateShortcut($path)
    if ($sc.Arguments -and $sc.Arguments.IndexOf($ProfileDir, [System.StringComparison]::OrdinalIgnoreCase) -lt 0) { $remove = $false }
  } catch { }
  if ($remove) { Remove-Item $path -Force -ErrorAction SilentlyContinue }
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

Write-Step "Aegis schliessen"
Stop-Aegis $ProfileDir
Write-Ok "Kein Aegis-Fenster mehr offen"

Write-Step "Firefox suchen"
$systemInfo = $null
if ($FirefoxPath) {
  if (-not (Test-Path $FirefoxPath)) { throw "Firefox fehlt: $FirefoxPath" }
  $systemInfo = Get-FirefoxInfo $FirefoxPath
} else {
  $found = Find-Firefox
  if ($found) { $systemInfo = Get-FirefoxInfo $found }
}
if ($systemInfo) { Write-Ok ("{0} ({1})" -f $systemInfo.Path, $systemInfo.Version) }
else { Write-Host "   Kein Firefox gefunden. Aegis kann einen eigenen Browserlauf nutzen." }

Write-Step "Erweiterung pruefen"
$xpi = $null
if ($SkipExtension) {
  Write-Host "   Uebersprungen (-SkipExtension)."
} else {
  $xpi = Get-Xpi $version
  if ($xpi.Signed) { Write-Ok ("Signierte XPI: " + $xpi.Signed.Name) }
  else { Write-Host ("   Unsignierte XPI: " + $xpi.Any.Name) }
}

Write-Step "Browser waehlen"
$browser = Get-RuntimeInfo
$usingRuntime = $false
if ($browser) {
  $usingRuntime = $true
  Write-Ok ("Aegis-Browserlauf: " + $browser.Version)
} elseif ($systemInfo -and ($SkipExtension -or $xpi.Signed -or $systemInfo.CanUnsigned)) {
  $browser = $systemInfo
  Write-Ok ("Vorhandener Firefox: " + $browser.Version)
} else {
  if ($NoRuntime) {
    if ($systemInfo) {
      $browser = $systemInfo
      Write-Warn "Kein eigener Browserlauf. Die Erweiterung wird nur temporaer geladen."
    } else {
      throw "Kein Firefox und kein Aegis-Browserlauf. Bitte -NoRuntime entfernen."
    }
  } else {
    Write-Warn "Firefox Release kann unsignierte Erweiterungen nicht dauerhaft laden."
    Write-Host "   Aegis richtet einen eigenen Browserlauf ein (Firefox Developer Edition, ca. 100 MB)."
    $answer = Read-Host "Jetzt herunterladen? (J/N)"
    if ($answer -and $answer -notmatch '^(?i)j') {
      if ($systemInfo) {
        $browser = $systemInfo
        Write-Warn "Uebersprungen. Die Erweiterung wird nur temporaer geladen."
      } else {
        throw "Ohne Browserlauf kann Aegis nicht installiert werden."
      }
    } else {
      try {
        Install-Runtime $runtimeDir
        $browser = Get-RuntimeInfo
        if (-not $browser) { throw "Der Browserlauf wurde nicht gefunden." }
        $usingRuntime = $true
        Write-Ok ("Aegis-Browserlauf: " + $browser.Version)
      } catch {
        if ($systemInfo) {
          $browser = $systemInfo
          Write-Warn $_.Exception.Message
          Write-Warn "Die Erweiterung wird nur temporaer geladen."
        } else {
          throw
        }
      }
    }
  }
}

Write-Step "Schwebende Seitenleiste"
# Die Seitenleiste braucht Code im Browserlauf: fx-autoconfig (MPL-2.0).
# Das betrifft nur den Aegis-Browserlauf, nie den normalen Firefox.
$autoconfig = Join-Path $root "autoconfig\program"
if ($usingRuntime -and (Test-Path (Join-Path $autoconfig "config.js"))) {
  Copy-Item (Join-Path $autoconfig "config.js") $runtimeDir -Force
  $prefDst = Join-Path $runtimeDir "defaults\pref"
  New-Item -ItemType Directory -Path $prefDst -Force | Out-Null
  Copy-Item (Join-Path $autoconfig "defaults\pref\config-prefs.js") $prefDst -Force
  Write-Ok "Apps öffnen sich im Panel statt in einem Tab"
} elseif ($usingRuntime) {
  Write-Warn "autoconfig-Dateien fehlen. Die Seitenleiste bleibt aus."
} else {
  Write-Host "   Nur mit eigenem Browserlauf (-NoRuntime gesetzt)."
}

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
if (-not $SkipExtension) {
  if ($xpi.Signed) {
    $extDir = Join-Path $ProfileDir "extensions"
    New-Item -ItemType Directory -Path $extDir -Force | Out-Null
    Get-ChildItem $extDir -Filter "aegis@novexhd.local*" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    Copy-Item $xpi.Signed.FullName (Join-Path $extDir "aegis@novexhd.local.xpi") -Force
    $extState = "signiert"
    Write-Ok "Wird beim naechsten Start automatisch geladen"
  } elseif ($browser.CanUnsigned) {
    $extDir = Join-Path $ProfileDir "extensions"
    New-Item -ItemType Directory -Path $extDir -Force | Out-Null
    Get-ChildItem $extDir -Filter "aegis@novexhd.local*" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    Copy-Item $xpi.Any.FullName (Join-Path $extDir "aegis@novexhd.local.xpi") -Force
    Add-Content -Path (Join-Path $ProfileDir "user.js") -Value 'user_pref("xpinstall.signatures.required", false);' -Encoding ASCII
    if ($usingRuntime) { $extState = "dauerhaft (Aegis-Browserlauf)" }
    else { $extState = "dauerhaft (Firefox Dev/ESR)" }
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
    if (-not $NoLaunch) {
      Start-Process -FilePath $browser.Path -ArgumentList ('-no-remote -profile "' + $ProfileDir + '" about:debugging#/runtime/this-firefox')
      Start-Sleep -Seconds 2
      Start-Process explorer.exe -ArgumentList ('/select,"' + $temporary + '"')
      $opened = $true
    }
  }
}

if (-not $NoShortcut) {
  Write-Step "Verknuepfungen"
  Copy-Item (Join-Path $root "assets\aegis.ico") (Join-Path $installRoot "aegis.ico") -Force
  $desktop = Join-Path ([Environment]::GetFolderPath("Desktop")) "Aegis.lnk"
  New-AegisShortcut $desktop $browser
  Write-Ok "Desktop\Aegis.lnk"

  $programs = Join-Path ([Environment]::GetFolderPath("Programs")) "Aegis.lnk"
  New-AegisShortcut $programs $browser
  Write-Ok "Startmenue\Aegis.lnk"

  $startup = Join-Path ([Environment]::GetFolderPath("Startup")) "Aegis.lnk"
  if ($NoAutostart) {
    Remove-AegisShortcut $startup
    Write-Host "   Autostart nicht eingerichtet (-NoAutostart)."
  } else {
    New-AegisShortcut $startup $browser
    Write-Ok "Autostart eingerichtet (Task-Manager -> Start-Apps)"
  }
} else {
  Write-Host "   Verknuepfungen uebersprungen (-NoShortcut)."
}

New-Item -ItemType Directory -Path $installRoot -Force | Out-Null
$data = [ordered]@{
  product = "Aegis Browser"
  version = $version
  installedAt = (Get-Date).ToString("s")
  profileDir = $ProfileDir
  browser = $browser.Path
  browserVersion = $browser.Version
  runtime = $usingRuntime
  extension = $extState
  autostart = ((-not $NoAutostart) -and (-not $NoShortcut))
}
$data | ConvertTo-Json | Set-Content -Path $markerPath -Encoding UTF8

Write-Step "Fertig"
Write-Host ("   Aegis:       " + $version)
Write-Host ("   Profil:      " + $ProfileDir)
Write-Host ("   Browser:     " + $browser.Path)
Write-Host ("   Erweiterung: " + $extState)
Write-Host ""
Write-Host "Dein normales Firefox-Profil wurde nicht angefasst."
if (-not $NoShortcut -and -not $NoAutostart) {
  Write-Host "Autostart: eingerichtet. Abschalten im Task-Manager unter Start-Apps."
}
Write-Host "Taskleiste: Aegis starten, dann Rechtsklick auf das Symbol in der Taskleiste -> An Taskleiste anheften."
Write-Host "Entfernen: Uninstall.bat"

if (-not $NoLaunch -and -not $opened) {
  $answer = Read-Host "Aegis jetzt starten? (J/N)"
  if ($answer -match '^(?i)j') {
    Start-Process -FilePath $browser.Path -ArgumentList ('-no-remote -profile "' + $ProfileDir + '"')
  }
}

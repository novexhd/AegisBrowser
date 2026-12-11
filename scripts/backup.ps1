#Requires -Version 5.1
<#
  Aegis - Profil sichern
  ------------------------------------------------------------
  Kopiert das Aegis-Profil in einen Zeitstempel-Ordner und packt es als ZIP.
  Passwoerter, Cookies und Schluessel werden standardmaessig NICHT mitgesichert.
  Fuer eine vollstaendige lokale Sicherung: -IncludeSecrets
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [string]$Dest = (Join-Path $env:USERPROFILE "Aegis-Backups"),
  [int]$Keep = 10,
  [switch]$IncludeSecrets,
  [string]$Reason = "manuell"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $ProfileDir)) {
  throw "Profil nicht gefunden: $ProfileDir"
}

New-Item -ItemType Directory -Path $Dest -Force | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$target = Join-Path $Dest ("aegis-" + $stamp)

# Cache und Absturzberichte nicht mitsichern.
$excludeDirs = @(
  "cache2", "startupCache", "shader-cache", "crashes",
  "minidumps", "datareporting", "saved-telemetry-pings"
)

# Geheimnisse nur auf Wunsch.
$excludeFiles = @()
if (-not $IncludeSecrets) {
  $excludeFiles = @(
    "logins.json", "key4.db", "key3.db",
    "cookies.sqlite", "cookies.sqlite-wal", "cookies.sqlite-shm",
    "cert9.db", "pkcs11.txt"
  )
}

$robocopyArgs = @($ProfileDir, $target, "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP")
if ($excludeDirs.Count -gt 0) { $robocopyArgs += "/XD"; $robocopyArgs += $excludeDirs }
if ($excludeFiles.Count -gt 0) { $robocopyArgs += "/XF"; $robocopyArgs += $excludeFiles }

robocopy @robocopyArgs | Out-Null
if ($LASTEXITCODE -gt 7) { throw "robocopy ist fehlgeschlagen (Code $LASTEXITCODE)." }

# Kleine Info-Datei dazu.
$info = @()
$info += "Aegis Sicherung"
$info += "Zeit:     $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
$info += "Grund:    $Reason"
$info += "Profil:   $ProfileDir"
$info += "Geheimnisse enthalten: $([bool]$IncludeSecrets)"
$info | Set-Content -Path (Join-Path $target "aegis-info.txt") -Encoding UTF8

$zip = Join-Path $Dest ("aegis-" + $stamp + ".zip")
Compress-Archive -Path (Join-Path $target "*") -DestinationPath $zip -Force
Remove-Item -Path $target -Recurse -Force

Write-Host "Sicherung: $zip" -ForegroundColor Green

# Alte Sicherungen aufraeumen.
$old = Get-ChildItem $Dest -Filter "aegis-*.zip" |
  Sort-Object LastWriteTime -Descending |
  Select-Object -Skip $Keep
foreach ($file in $old) {
  Remove-Item $file.FullName -Force
  Write-Host "Alt entfernt: $($file.Name)" -ForegroundColor DarkGray
}

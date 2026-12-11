#Requires -Version 5.1
<#
  Aegis - Sicherung vor einem Firefox-Update
  ------------------------------------------------------------
  Merkt sich die Firefox-Version und sichert das Aegis-Profil.
  Vor jedem Update einmal ausfuehren.
#>

[CmdletBinding()]
param(
  [string]$ProfileDir = (Join-Path $env:LOCALAPPDATA "Aegis\profile"),
  [string]$Dest = (Join-Path $env:USERPROFILE "Aegis-Backups"),
  [string]$FirefoxPath = ""
)

$ErrorActionPreference = "Stop"

if (-not $FirefoxPath) {
  $candidates = @()
  if ($env:ProgramFiles) { $candidates += (Join-Path $env:ProgramFiles "Mozilla Firefox\firefox.exe") }
  if (${env:ProgramFiles(x86)}) { $candidates += (Join-Path ${env:ProgramFiles(x86)} "Mozilla Firefox\firefox.exe") }
  if ($env:LOCALAPPDATA) { $candidates += (Join-Path $env:LOCALAPPDATA "Mozilla Firefox\firefox.exe") }
  foreach ($path in $candidates) {
    if ($path -and (Test-Path $path)) { $FirefoxPath = $path; break }
  }
}

$version = "unbekannt"
if ($FirefoxPath -and (Test-Path $FirefoxPath)) {
  $version = (Get-Item $FirefoxPath).VersionInfo.ProductVersion
}

Write-Host "Firefox-Version: $version" -ForegroundColor Cyan
Write-Host "Sichere Profil vor dem Update ..." -ForegroundColor Cyan

& (Join-Path $PSScriptRoot "backup.ps1") `
  -ProfileDir $ProfileDir `
  -Dest $Dest `
  -Reason ("vor-Update Firefox " + $version)

Write-Host @"

Fertig. Wenn das Update Probleme macht:
  1. Firefox schliessen.
  2. ZIP aus $Dest entpacken.
  3. Inhalt zurueck nach $ProfileDir kopieren.
  4. Alte Firefox-Version wieder installieren, falls die neue Version
     das Profil schon veraendert hat.

Ein Zurueck auf eine alte Firefox-Version kann Daten kosten.
Vorher eine zweite Sicherung anlegen.
"@ -ForegroundColor Gray

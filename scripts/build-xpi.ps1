#Requires -Version 5.1
<#
  Aegis - Erweiterung als XPI bauen
  ------------------------------------------------------------
  Packt den Inhalt von extension\ in dist\aegis-<version>.xpi.
  Die manifest.json muss direkt im Archiv liegen, nicht in einem Unterordner.
#>

[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$ext = Join-Path $root "extension"
$dist = Join-Path $root "dist"
$manifestPath = Join-Path $ext "manifest.json"

if (-not (Test-Path $manifestPath)) { throw "manifest.json fehlt." }

$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
$version = $manifest.version
New-Item -ItemType Directory -Path $dist -Force | Out-Null

$zip = Join-Path $dist ("aegis-" + $version + ".zip")
$xpi = Join-Path $dist ("aegis-" + $version + ".xpi")

if (Test-Path $zip) { Remove-Item $zip -Force }
if (Test-Path $xpi) { Remove-Item $xpi -Force }

Compress-Archive -Path (Join-Path $ext "*") -DestinationPath $zip -CompressionLevel Optimal
Move-Item -Path $zip -Destination $xpi -Force

$size = [math]::Round((Get-Item $xpi).Length / 1KB, 1)
Write-Host "Gebaut: $xpi ($size KB)" -ForegroundColor Green
Write-Host "Installation: Datei in Firefox oeffnen und 'Hinzufuegen' klicken." -ForegroundColor Gray
Write-Host "Hinweis: Firefox Release verlangt eine signierte Erweiterung." -ForegroundColor Yellow

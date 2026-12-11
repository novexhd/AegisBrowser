#Requires -Version 5.1
<#
  Aegis - Erweiterung als XPI bauen
  ------------------------------------------------------------
  Packt den Inhalt von extension\ in dist\aegis-<version>.xpi.
  manifest.json liegt direkt im Archiv, nicht in einem Unterordner.
  Alle Pfade im Archiv nutzen /, wie es Firefox erwartet.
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

$xpi = Join-Path $dist ("aegis-" + $version + ".xpi")
if (Test-Path $xpi) { Remove-Item $xpi -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$stream = [System.IO.File]::Open($xpi, [System.IO.FileMode]::CreateNew)
$archive = New-Object System.IO.Compression.ZipArchive($stream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  $files = Get-ChildItem $ext -Recurse -File
  foreach ($file in $files) {
    $rel = $file.FullName.Substring($ext.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $archive, $file.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $archive.Dispose()
  $stream.Dispose()
}

$size = [math]::Round((Get-Item $xpi).Length / 1KB, 1)
Write-Host "Gebaut: $xpi ($size KB)" -ForegroundColor Green
Write-Host "Installation: Datei in Firefox oeffnen und 'Hinzufuegen' klicken." -ForegroundColor Gray
Write-Host "Hinweis: Firefox Release verlangt eine signierte Erweiterung." -ForegroundColor Yellow

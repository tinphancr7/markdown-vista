# Packs plugin/ into Markdown-Vista-<version>.zip and unpacks a copy into Dist for checking.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$version=(Get-Content "$PSScriptRoot\plugin\orca-plugin.json" -Raw | ConvertFrom-Json).version
$root="$PSScriptRoot\plugin"; $zipPath="$PSScriptRoot\Markdown-Vista-$version.zip"; $dist="$PSScriptRoot\Dist\Markdown-Vista-$version"
if((Test-Path $zipPath) -or (Test-Path $dist)){ throw "Version $version is already packed. Raise the version or remove its ZIP and Dist folder." }
$zip=[IO.Compression.ZipFile]::Open($zipPath,[IO.Compression.ZipArchiveMode]::Create)
try{ Get-ChildItem $root -Recurse -File | ForEach-Object { $name=$_.FullName.Substring($root.Length+1).Replace('\','/')
  if($name -notmatch '^(\.|node_modules/|tsconfig\.json)'){ [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$name,[IO.Compression.CompressionLevel]::Optimal); $name } } }finally{ $zip.Dispose() }
[IO.Compression.ZipFile]::ExtractToDirectory($zipPath,$dist)
"$zipPath $((Get-Item $zipPath).Length) bytes"

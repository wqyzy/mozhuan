param(
  [string]$BuildRoot = "",
  [string]$NativeProject = ""
)

$ErrorActionPreference = "Stop"
$nativeName = [char]0x9B54 + [char]0x7816
$ProjectRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($BuildRoot)) { $BuildRoot = Join-Path $ProjectRoot "game\build\bytedance-mini-game" }
if ([string]::IsNullOrWhiteSpace($NativeProject)) { $MainProjectRoot = Join-Path (Split-Path -Parent $ProjectRoot) "douyin-minigame-competition"; $NativeProject = Join-Path $MainProjectRoot $nativeName }
$nativeConfig = Get-Content -LiteralPath (Join-Path $NativeProject "project.config.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $nativeConfig.appid) { throw "Native project appid is missing" }

$buildConfigPath = Join-Path $BuildRoot "project.config.json"
if (-not (Test-Path -LiteralPath $buildConfigPath)) { throw "Build config missing: $buildConfigPath" }
$buildConfig = Get-Content -LiteralPath $buildConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$buildConfig.appid = $nativeConfig.appid
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($buildConfigPath, ($buildConfig | ConvertTo-Json -Compress), $utf8NoBom)

foreach ($file in @("game.js","game.json","project.config.json")) {
  if (-not (Test-Path -LiteralPath (Join-Path $BuildRoot $file))) { throw "Required build file missing: $file" }
}

[pscustomobject]@{
  ok = $true
  build_root = $BuildRoot
  appid = $nativeConfig.appid
} | ConvertTo-Json

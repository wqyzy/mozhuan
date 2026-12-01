param(
  [string]$BuildRoot = "D:\ccproject\douyin-minigame-competition\game\build\bytedance-mini-game",
  [string]$NativeProject = "D:\ccproject\douyin-minigame-competition\魔砖"
)

$ErrorActionPreference = "Stop"
$nativeName = [char]0x9B54 + [char]0x7816
$ProjectRoot = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $BuildRoot))
$NativeProject = Join-Path $ProjectRoot $nativeName
$nativeConfig = Get-Content -LiteralPath (Join-Path $NativeProject "project.config.json") -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $nativeConfig.appid) { throw "Native project appid is missing" }

$buildConfigPath = Join-Path $BuildRoot "project.config.json"
if (-not (Test-Path -LiteralPath $buildConfigPath)) { throw "Build config missing: $buildConfigPath" }
$buildConfig = Get-Content -LiteralPath $buildConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$buildConfig.appid = $nativeConfig.appid
$buildConfig | ConvertTo-Json -Compress | Set-Content -LiteralPath $buildConfigPath -Encoding UTF8

foreach ($file in @("game.js","game.json","project.config.json")) {
  if (-not (Test-Path -LiteralPath (Join-Path $BuildRoot $file))) { throw "Required build file missing: $file" }
}

[pscustomobject]@{
  ok = $true
  build_root = $BuildRoot
  appid = $nativeConfig.appid
} | ConvertTo-Json

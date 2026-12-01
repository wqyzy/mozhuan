param(
  [string]$BuildRoot = "",
  [string]$NativeProject = ""
)

$ErrorActionPreference = "Stop"
$nativeName = [char]0x9B54 + [char]0x7816
$ProjectRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($BuildRoot)) { $BuildRoot = Join-Path $ProjectRoot "game\build\bytedance-mini-game" }
if ([string]::IsNullOrWhiteSpace($NativeProject)) { $MainProjectRoot = Join-Path (Split-Path -Parent $ProjectRoot) "douyin-minigame-competition"; $NativeProject = Join-Path $MainProjectRoot $nativeName }
$buildConfigPath = Join-Path $BuildRoot "project.config.json"
$nativeConfigPath = Join-Path $NativeProject "project.config.json"
if (-not (Test-Path -LiteralPath $buildConfigPath)) { throw "Build config missing: $buildConfigPath" }
if (-not (Test-Path -LiteralPath $nativeConfigPath)) { throw "Native config missing: $nativeConfigPath" }

$buildConfig = Get-Content -LiteralPath $buildConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
$nativeConfig = Get-Content -LiteralPath $nativeConfigPath -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not $nativeConfig.appid) { throw "Native project appid is missing" }
if ($buildConfig.appid -ne $nativeConfig.appid) { throw "Build appid mismatch: $($buildConfig.appid) != $($nativeConfig.appid)" }

$mainJs = Join-Path $BuildRoot "assets\main\index.js"
if (-not (Test-Path -LiteralPath $mainJs)) { throw "Main JS missing: $mainJs" }
$mainHash = (Get-FileHash -LiteralPath $mainJs -Algorithm SHA256).Hash
$mainText = Get-Content -LiteralPath $mainJs -Raw -Encoding UTF8
& node --check $mainJs
if ($LASTEXITCODE -ne 0) { throw "Release main JS syntax check failed." }
if ($mainText.Contains('__FURNACE_FIRE_AUTOMATION__') -or $mainText.Contains('__furnaceFireAutomation__')) {
  throw 'Release bundle contains automation API markers; build-time stripping is required.'
}
$files = @(Get-ChildItem -LiteralPath $BuildRoot -Recurse -File)
$totalBytes = ($files | Measure-Object -Property Length -Sum).Sum

[pscustomobject]@{
  ok = $true
  build_root = $BuildRoot
  appid = $buildConfig.appid
  file_count = $files.Count
  total_bytes = $totalBytes
  main_js_sha256 = $mainHash
  checked_at = (Get-Date).ToString("o")
} | ConvertTo-Json -Depth 4

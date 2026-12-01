param()

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  "===== DAILY START CHECK ====="
  "Time: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"

  "===== 1. Session and repository ====="
  & (Join-Path $root "scripts\start-session.ps1")

  "===== 2. Open risks ====="
  $riskPath = Join-Path $root "docs/project/risk-register.md"
  Select-String -LiteralPath $riskPath -Pattern '\|\s*(Open|Pending)\s*\|' -Encoding UTF8 | ForEach-Object { $_.Line }

  "===== 3. TODO markers ====="
  $todoHits = @()
  foreach ($dir in @("game/assets", "tests")) {
    $full = Join-Path $root $dir
    if (Test-Path -LiteralPath $full) {
      $todoHits += Get-ChildItem -LiteralPath $full -Recurse -File -Include *.ts,*.js,*.mjs | Select-String -Pattern 'TODO|FIXME|HACK' -Encoding UTF8
    }
  }
  if ($todoHits.Count -eq 0) { "No TODO/FIXME/HACK markers found" } else { $todoHits | ForEach-Object { "$($_.Path):$($_.LineNumber): $($_.Line.Trim())" } }

  "===== 4. Build and platform ====="
  $buildRoot = Join-Path $root "game/build/bytedance-mini-game"
  foreach ($file in @("game.js","game.json","project.config.json")) {
    "$file : $(Test-Path -LiteralPath (Join-Path $buildRoot $file))"
  }
  if (Test-Path -LiteralPath $buildRoot) {
    $size = (Get-ChildItem -LiteralPath $buildRoot -Recurse -File | Measure-Object Length -Sum).Sum
    "Package size: $([math]::Round($size/1MB,2)) MB (main package target <= 4MB)"
  }

  "===== 5. Douyin IDE ====="
  $douyinRoot = "D:\" + [string]::Concat([char]0x6296,[char]0x97F3,[char]0x5F00,[char]0x53D1,[char]0x8005,[char]0x5DE5,[char]0x5177)
  $ide = Join-Path $douyinRoot "@bytedminiprogram-ide\resources\douyin-ide-skill\douyinide.cmd"
  if (Test-Path -LiteralPath $ide) { & $ide check-ide-status -c DeepSeek } else { "Warning: Douyin CLI not found" }

  "===== 6. Mnemon ====="
  $mnemon = "D:\mnemon-cli\mnemon.cmd"
  if (Test-Path -LiteralPath $mnemon) {
    $env:MNEMON_DATA_DIR = "D:\mnemon-data"
    & $mnemon status --store douyin-minigame-competition
  } else { "Warning: Mnemon CLI not found" }

  "===== START CHECK COMPLETE ====="
  "Agent: report current status, suggested tasks, risks and blockers in plain Chinese."
} finally {
  Pop-Location
}

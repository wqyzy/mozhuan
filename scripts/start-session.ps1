param([switch]$NoPull)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  $branch = (& git rev-parse --abbrev-ref HEAD).Trim()
  $dirty = @(& git status --porcelain)
  "===== SESSION START ====="
  "branch=$branch"
  "dirty_files=$($dirty.Count)"

  & git fetch origin 2>$null
  if ($LASTEXITCODE -ne 0) { "warning: git fetch failed; using local refs" }

  if ($branch -eq "main" -and $dirty.Count -eq 0 -and -not $NoPull) {
    & git pull --ff-only
    if ($LASTEXITCODE -ne 0) { "warning: git pull failed; resolve before development" }
  } elseif ($branch -eq "main" -and $dirty.Count -gt 0) {
    "warning: main has uncommitted changes; pull skipped"
  }

  "===== VALIDATOR ====="
  & (Join-Path $root "scripts\validate-workspace.ps1")
  $validatorExit = $LASTEXITCODE

  "===== STATUS ====="
  Get-Content -LiteralPath (Join-Path $root "docs/project/STATUS.md") -Encoding UTF8

  "===== OPEN TASKS ====="
  $taskPath = Join-Path $root ".trae/specs/bootstrap-douyin-minigame-competition-entry/tasks.md"
  Select-String -LiteralPath $taskPath -Pattern '^\s*-\s*\[\s\]\s' -Encoding UTF8 | ForEach-Object { $_.Line }

  "===== RECENT COMMITS ====="
  & git log --oneline -5

  if ($validatorExit -ne 0) { exit $validatorExit }
} finally {
  Pop-Location
}

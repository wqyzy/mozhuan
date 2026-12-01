param()

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  "===== DAILY END CHECK ====="
  "Time: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"

  "===== 1. Workspace ====="
  & (Join-Path $root "scripts\validate-workspace.ps1")
  git status --short --branch

  "===== 2. Today's commits ====="
  $since = (Get-Date).Date.ToString('yyyy-MM-dd HH:mm:ss')
  git log --since="$since" --oneline --decorate

  "===== 3. Uncommitted changes ====="
  $changed = @(git diff --name-only) + @(git diff --cached --name-only)
  if ($changed.Count -eq 0) { "None" } else { $changed | Sort-Object -Unique }

  "===== 4. Untracked files ====="
  $untracked = @(git ls-files --others --exclude-standard)
  if ($untracked.Count -eq 0) { "None" } else { $untracked }

  "===== 5. Temporary file candidates ====="
  $tempRoot = Join-Path $root "_temp"
  $tempFiles = @()
  if (Test-Path -LiteralPath $tempRoot) {
    $tempFiles = Get-ChildItem -LiteralPath $tempRoot -Recurse -File | Sort-Object LastWriteTime -Descending
  }
  if ($tempFiles.Count -eq 0) { "None" } else {
    "Temporary file count: $($tempFiles.Count)"
    $tempFiles | Select-Object -First 50 | ForEach-Object { "$($_.FullName) | $($_.Length) bytes | $($_.LastWriteTime.ToString('yyyy-MM-dd HH:mm'))" }
    if ($tempFiles.Count -gt 50) { "… $($tempFiles.Count - 50) more temporary files omitted" }
  }

  "===== 6. Log and backup candidates ====="
  $junk = Get-ChildItem -LiteralPath $root -Recurse -File | Where-Object {
    $_.Extension -in @('.log','.tmp','.bak') -and
    $_.FullName -notmatch '\\(_temp|\.git|node_modules|build|library|temp|profiles)\\'
  }
  if ($null -eq $junk) { "None" } else { $junk | ForEach-Object { "$($_.FullName) | $($_.Length) bytes | $($_.LastWriteTime.ToString('yyyy-MM-dd HH:mm'))" } }

  "===== 7. Generated directories ====="
  "game/build, game/library, game/temp and game/profiles are generated; cleanup requires user confirmation."

  "===== END CHECK TODO ====="
  "1. Update STATUS, tasks, decisions, risks, validation and indexes."
  "2. Summarize today in plain Chinese: completed work, evidence, open issues and next steps."
  "3. List cleanup candidates; do not delete or move without user confirmation."
} finally {
  Pop-Location
}

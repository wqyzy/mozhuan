param(
  [string]$SourceRoot = "D:\ccproject\douyin-minigame-competition",
  [string]$BackupRoot = "D:\ccproject\douyin-minigame-competition-backups",
  [string]$MnemonDataRoot = "D:\mnemon-data",
  [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $SourceRoot -PathType Container)) {
  throw "SourceRoot does not exist: $SourceRoot"
}
if (-not (Test-Path -LiteralPath (Join-Path $SourceRoot ".git"))) {
  throw "SourceRoot is not a Git repository: $SourceRoot"
}

$SourceRoot = (Resolve-Path -LiteralPath $SourceRoot).Path
$BackupRoot = [System.IO.Path]::GetFullPath($BackupRoot)
if ($BackupRoot -eq $SourceRoot -or $BackupRoot.StartsWith($SourceRoot + "\", [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "BackupRoot must be outside SourceRoot: $BackupRoot"
}

New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$destination = Join-Path $BackupRoot $stamp
New-Item -ItemType Directory -Path $destination | Out-Null

$excludeDirs = @("_temp","library","temp","local","build","profiles","logs","node_modules","repos")
$robocopyArgs = @($SourceRoot, $destination, "/E", "/R:1", "/W:1", "/NFL", "/NDL", "/NP", "/NJH", "/NJS")
foreach ($dir in $excludeDirs) { $robocopyArgs += @("/XD", $dir) }
& robocopy @robocopyArgs | Out-Null
$copyExit = $LASTEXITCODE
if ($copyExit -ge 8) { throw "Robocopy failed with exit code $copyExit" }

$commit = (& git -C $SourceRoot rev-parse HEAD 2>$null)
$branch = (& git -C $SourceRoot rev-parse --abbrev-ref HEAD 2>$null)
$remote = (& git -C $SourceRoot remote get-url origin 2>$null)
$manifest = @(
  "backup_time=$stamp",
  "source=$SourceRoot",
  "destination=$destination",
  "git_commit=$commit",
  "git_branch=$branch",
  "git_remote=$remote",
  "retention_days=$RetentionDays",
  "robocopy_exit=$copyExit"
)
$tempDir = Join-Path $destination "_temp"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
$sourceTempReadme = Join-Path $SourceRoot "_temp\README.md"
if (Test-Path -LiteralPath $sourceTempReadme) { Copy-Item -LiteralPath $sourceTempReadme -Destination (Join-Path $tempDir "README.md") -Force }
$manifest | Set-Content -LiteralPath (Join-Path $tempDir "backup-manifest.txt") -Encoding UTF8
$destination | Set-Content -LiteralPath (Join-Path $BackupRoot "latest.txt") -Encoding UTF8

$mnemonDestination = $null
if (Test-Path -LiteralPath $MnemonDataRoot -PathType Container) {
  $mnemonRoot = Join-Path $BackupRoot "mnemon"
  $mnemonDestination = Join-Path $mnemonRoot $stamp
  New-Item -ItemType Directory -Force -Path $mnemonDestination | Out-Null
  & robocopy $MnemonDataRoot $mnemonDestination /E /R:1 /W:1 /NFL /NDL /NP /NJH /NJS | Out-Null
  $mnemonCopyExit = $LASTEXITCODE
  if ($mnemonCopyExit -ge 8) { throw "Mnemon backup failed with exit code $mnemonCopyExit" }
}

$cutoff = (Get-Date).AddDays(-$RetentionDays)
$removed = @()
$retentionRoots = @($BackupRoot)
if (Test-Path -LiteralPath (Join-Path $BackupRoot "mnemon") -PathType Container) { $retentionRoots += Join-Path $BackupRoot "mnemon" }
foreach ($retentionRoot in $retentionRoots) {
  Get-ChildItem -LiteralPath $retentionRoot -Directory | Where-Object {
    $_.Name -match "^\d{4}-\d{2}-\d{2}-\d{6}$" -and $_.CreationTime -lt $cutoff
  } | ForEach-Object {
    $target = [System.IO.Path]::GetFullPath($_.FullName)
    if (-not $target.StartsWith($retentionRoot + "\", [System.StringComparison]::OrdinalIgnoreCase)) {
      throw "Refusing to remove path outside retention root: $target"
    }
    $removed += $target
    Remove-Item -LiteralPath $target -Recurse -Force
  }
}

[pscustomobject]@{
  ok = $true
  destination = $destination
  git_commit = $commit
  git_branch = $branch
  robocopy_exit = $copyExit
  mnemon_destination = $mnemonDestination
  removed_old_backups = $removed
} | ConvertTo-Json -Depth 4

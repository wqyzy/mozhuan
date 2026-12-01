param(
  [string]$SourceRoot = "D:\ccproject\douyin-minigame-competition",
  [string]$BackupRoot = "D:\ccproject\douyin-minigame-competition-backups",
  [string]$MnemonDataRoot = "D:\mnemon-data",
  [int]$RetentionDays = 30)

$ErrorActionPreference = "Stop"

if (-not (Test-Path -LiteralPath $SourceRoot -PathType Container)) {
  throw "SourceRoot does not exist: $SourceRoot"
}
if (-not (Test-Path -LiteralPath (Join-Path $SourceRoot ".git"))) {
  throw "SourceRoot is not a Git repository: $SourceRoot"
}

$SourceRoot = (Resolve-Path -LiteralPath $SourceRoot).Path
$BackupRoot = [System.IO.Path]::GetFullPath($BackupRoot)

function Test-PathInside([string]$Candidate, [string]$Parent) {
  return $Candidate -eq $Parent -or $Candidate.StartsWith($Parent + "\", [System.StringComparison]::OrdinalIgnoreCase)
}

# Discover every linked worktree so the local second backup does not silently
# omit sibling worktrees such as the MVP development checkout.
$worktreeRecords = [System.Collections.Generic.List[object]]::new()
$current = $null
$porcelain = @(& git -C $SourceRoot worktree list --porcelain)
foreach ($line in $porcelain) {
  if ($line -match "^worktree (.+)$") {
    if ($null -ne $current) { $worktreeRecords.Add([pscustomobject]$current) }
    $current = @{ Path = $Matches[1]; Head = ""; Branch = "" }
  } elseif ($null -ne $current -and $line -match "^HEAD (.+)$") {
    $current.Head = $Matches[1]
  } elseif ($null -ne $current -and $line -match "^branch (.+)$") {
    $current.Branch = $Matches[1]
  }
}
if ($null -ne $current) { $worktreeRecords.Add([pscustomobject]$current) }

$sourceRoots = [System.Collections.Generic.List[string]]::new()
$sourceRoots.Add($SourceRoot)
foreach ($record in $worktreeRecords) {
  $path = [System.IO.Path]::GetFullPath($record.Path)
  if ($path -ne $SourceRoot -and (Test-Path -LiteralPath $path -PathType Container)) {
    $record.Path = $path
    if (-not $sourceRoots.Contains($path)) { $sourceRoots.Add($path) }
  }
}

foreach ($source in $sourceRoots) {
  if (Test-PathInside $BackupRoot $source) {
    throw "BackupRoot must be outside every source worktree: $source"
  }
}

New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$destination = Join-Path $BackupRoot $stamp
New-Item -ItemType Directory -Path $destination | Out-Null

$excludeDirs = @("_temp", "library", "temp", "local", "build", "profiles", "logs", "node_modules", "repos")

# Copy the primary checkout at the backup root, preserving the historical layout.
$robocopyArgs = @($SourceRoot, $destination, "/E", "/R:1", "/W:1", "/NFL", "/NDL", "/NP", "/NJH", "/NJS")
foreach ($dir in $excludeDirs) { $robocopyArgs += @("/XD", $dir) }
# Nested linked worktrees are copied separately below to avoid duplicate trees.
foreach ($record in $worktreeRecords) {
  $path = [System.IO.Path]::GetFullPath($record.Path)
  if ($path -ne $SourceRoot -and (Test-PathInside $path $SourceRoot)) {
    $robocopyArgs += @("/XD", $path)
  }
}
& robocopy @robocopyArgs | Out-Null
$copyExit = $LASTEXITCODE
if ($copyExit -ge 8) { throw "Robocopy failed with exit code $copyExit" }

$worktreeBackups = [System.Collections.Generic.List[object]]::new()
$externalRoot = Join-Path $destination "_external_worktrees"
foreach ($record in $worktreeRecords) {
  $path = [System.IO.Path]::GetFullPath($record.Path)
  if ($path -eq $SourceRoot -or -not (Test-Path -LiteralPath $path -PathType Container)) { continue }
  $branch = $record.Branch -replace "^refs/heads/", ""
  if ([string]::IsNullOrWhiteSpace($branch)) { $branch = Split-Path -Leaf $path }
  $safeName = ($branch -replace "[^A-Za-z0-9._-]", "_").Trim("_")
  if ([string]::IsNullOrWhiteSpace($safeName)) { $safeName = "worktree" }
  $target = Join-Path $externalRoot $safeName
  if (Test-Path -LiteralPath $target) { $target = Join-Path $externalRoot ($safeName + "-" + $record.Head.Substring(0, [Math]::Min(8, $record.Head.Length))) }
  New-Item -ItemType Directory -Force -Path $target | Out-Null
  $args = @($path, $target, "/E", "/R:1", "/W:1", "/NFL", "/NDL", "/NP", "/NJH", "/NJS")
  foreach ($dir in $excludeDirs) { $args += @("/XD", $dir) }
  & robocopy @args | Out-Null
  $exit = $LASTEXITCODE
  if ($exit -ge 8) { throw ("Robocopy failed for worktree " + $path + ": " + $exit) }
  $worktreeBackups.Add([pscustomobject]@{
    source = $path
    destination = $target
    git_commit = $record.Head
    git_branch = $branch
    robocopy_exit = $exit
  })
}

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
  "worktree_count=$($worktreeBackups.Count)",
  "retention_days=$RetentionDays",
  "robocopy_exit=$copyExit"
)
foreach ($item in $worktreeBackups) {
  $manifest += "worktree_source=$($item.source)"
  $manifest += "worktree_destination=$($item.destination)"
  $manifest += "worktree_commit=$($item.git_commit)"
  $manifest += "worktree_branch=$($item.git_branch)"
}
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
  worktree_backups = @($worktreeBackups)
  mnemon_destination = $mnemonDestination
  removed_old_backups = $removed
} | ConvertTo-Json -Depth 6

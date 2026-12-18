param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = [System.Collections.Generic.List[string]]::new()
$nativeProject = [char]0x9B54 + [char]0x7816

$requiredDirs = @(
  '.workbuddy','.trae','.trae/specs','docs','deep-research-reports',$nativeProject,'docs/project','docs/project/reviews','docs/design','docs/engineering','docs/validation',
  'docs/design/game-design','docs/design/game-design/versions','docs/design/game-design/versions/v0.1','docs/design/game-design/versions/v0.3','docs/design/game-design/versions/v0.4',
  'docs/design/stories','docs/design/stories/shadow-puppet-apprentice','docs/design/stories/furnace-fire','docs/design/stories/furnace-fire/versions','docs/design/stories/furnace-fire/versions/v0.1','docs/design/stories/shadow-puppet-apprentice/versions',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1','docs/design/analysis','docs/design/templates',
  'docs/research','docs/research/competitor','docs/research/tech-stack','docs/research/platform',
  'docs/research/market','docs/research/competition','docs/operations','docs/templates','game','assets-source','builds',
  'scripts','tests','tools','_temp','_archive','game/assets'
)
$requiredFiles = @(
  'AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore','.workbuddy/rules.md',
  "$nativeProject/project.config.json","$nativeProject/game.json","$nativeProject/game.js","$nativeProject/icon.png",
  'docs/README.md','docs/project/competition-brief.md','docs/project/directory-standard.md',
  'docs/project/document-management.md','docs/project/workflow.md','docs/project/tech-stack.md',
  'docs/project/roadmap.md','docs/project/decision-log.md','docs/project/risk-register.md','docs/project/STATUS.md',
  'docs/project/2026-12-01-q2-closure.md','docs/project/2026-12-01-q4-closure.md','docs/project/developer-onboarding.md','docs/project/reviews/20261201-predevelopment-final-audit/final-report.md','docs/project/parallel-development-and-sync.md','docs/operations/trae-evidence/README.md',
  'docs/project/reviews/20261130-project-management-optimization/final-report.md',
  'docs/design/game-design-document.md','docs/design/INDEX.md','docs/design/version-management.md',
  'docs/design/game-design/README.md','docs/design/game-design/versions/v0.1/meta.md',
  'docs/design/game-design/versions/v0.1/design.md','docs/design/game-design/versions/v0.1/mechanics.md',
  'docs/design/game-design/versions/v0.1/ui-ux.md','docs/design/game-design/versions/v0.1/art-audio.md',
  'docs/design/game-design/versions/v0.1/acceptance.md','docs/design/game-design/versions/v0.1/changelog.md',
  'docs/design/game-design/versions/v0.1/review.md','docs/design/stories/README.md',
  'docs/design/game-design/versions/v0.3/meta.md','docs/design/game-design/versions/v0.3/design.md',
  'docs/design/game-design/versions/v0.3/mechanics.md','docs/design/game-design/versions/v0.3/ui-ux.md',
  'docs/design/game-design/versions/v0.3/art-audio.md','docs/design/game-design/versions/v0.3/acceptance.md',
  'docs/design/game-design/versions/v0.3/changelog.md','docs/design/game-design/versions/v0.3/review.md',
  'docs/design/game-design/versions/v0.4/meta.md','docs/design/game-design/versions/v0.4/core-contract.md',
  'docs/design/game-design/versions/v0.4/scope.md','docs/design/game-design/versions/v0.4/design.md',
  'docs/design/game-design/versions/v0.4/mechanics.md','docs/design/game-design/versions/v0.4/ui-ux.md',
  'docs/design/game-design/versions/v0.4/art-audio.md','docs/design/game-design/versions/v0.4/data-contracts.md',
  'docs/design/game-design/versions/v0.4/acceptance.md','docs/design/game-design/versions/v0.4/changelog.md',
  'docs/design/game-design/versions/v0.4/review.md',
  'docs/design/stories/furnace-fire/README.md','docs/design/stories/furnace-fire/versions/v0.1/meta.md',
  'docs/design/stories/furnace-fire/versions/v0.1/story-bible.md','docs/design/stories/furnace-fire/versions/v0.1/episode-01.md',
  'docs/design/stories/furnace-fire/versions/v0.1/characters.md','docs/design/stories/furnace-fire/versions/v0.1/props.md',
  'docs/design/stories/furnace-fire/versions/v0.1/locations.md','docs/design/stories/furnace-fire/versions/v0.1/migration-map.md',
  'docs/design/stories/furnace-fire/versions/v0.1/changelog.md','docs/design/stories/furnace-fire/versions/v0.1/review.md',
  'docs/design/stories/shadow-puppet-apprentice/README.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/meta.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/story-bible.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/episode-01.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/characters.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/props.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/locations.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/changelog.md',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1/review.md',
  'docs/design/analysis/2026-11-30-shadow-puppet-apprentice-v0.1-review.md',
  'docs/engineering/architecture.md',
  'docs/engineering/coding-standards.md','docs/engineering/build-release.md',
  'docs/engineering/performance-budget.md','docs/engineering/interface-contract.md','docs/engineering/collaboration-model.md','docs/validation/test-plan.md',
  'docs/validation/acceptance-checklist.md','docs/validation/2026-11-30-workspace-baseline-validation.md','docs/research/README.md','docs/research/source-manifest.md',
  'docs/research/sources.md','docs/research/2026-11-30-addictive-minigame-design-summary.md',
  'deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/report.html',
  'deep-research-reports/2026-11-30-addictive-minigame-design-7f3a/stitched.md',
  'docs/research/competitor/README.md',
  'docs/research/competitor/2026-11-29-three-opensource-projects-summary.md',
  'docs/research/competitor/2026-11-29-three-opensource-projects-full-report.md',
  'docs/research/competitor/2026-11-29-three-opensource-projects-citations.json',
  'docs/research/competitor/2026-11-29-three-opensource-projects-review.md',
  'docs/research/tech-stack/README.md','docs/research/tech-stack/2026-11-29-ai-learning-stack-by-trae.md',
  'docs/research/platform/README.md','docs/research/platform/2026-11-29-douyin-minigame-technical-gaps.md',
  'docs/research/market/README.md','docs/research/competition/README.md',
  'docs/research/competition/2026-11-29-official-rules-verification.md',
  'docs/research/competition/2026-11-29-trae-official-9-directions.jpeg',
  'scripts/start-session.ps1','scripts/start-day.ps1','scripts/end-day.ps1','scripts/backup-workspace.ps1','scripts/prepare-bytedance-build.ps1','docs/operations/submission-checklist.md','game/README.md','game/package.json','game/project.json','game/tsconfig.json','game/assets/main.scene','game/assets/main.scene.meta','game/assets/README.md.meta','docs/validation/2026-12-01-furnace-fire-baseline-validation.md','docs/validation/2026-12-01-douyin-preview-validation.md','docs/project/reviews/20261201-overall-project-review/implementation-plan.md','assets-source/asset-register.md',
  'assets-source/licenses.md','builds/README.md','scripts/validate-workspace.ps1'
)
$allowedRootFiles = @('AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore')
$allowedRootDirs = @('.agents','.workbuddy','.trae','.stepcode','docs','deep-research-reports','game',$nativeProject,'assets-source','builds','scripts','tests','tools','_temp','_archive')

foreach ($dir in $requiredDirs) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $dir) -PathType Container)) {
    $errors.Add("Missing directory: $dir")
  }
}
foreach ($file in $requiredFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $file) -PathType Leaf)) {
    $errors.Add("Missing file: $file")
  }
}

Get-ChildItem -LiteralPath $root -File | ForEach-Object {
  if ($_.Name -notin $allowedRootFiles) {
    $errors.Add("Unexpected root file: $($_.Name)")
  }
}
Get-ChildItem -LiteralPath $root -Directory | ForEach-Object {
  if ($_.Name -eq 'log') {
    $nonLogFiles = @(Get-ChildItem -LiteralPath $_.FullName -File | Where-Object { $_.Extension -ne '.log' })
    if ($nonLogFiles.Count -eq 0) { return }
  }
  if ($_.Name -notin $allowedRootDirs) {
    $errors.Add("Unexpected root directory: $($_.Name)")
  }
}

$claude = Join-Path $root 'CLAUDE.md'
$gemini = Join-Path $root 'GEMINI.md'
if ((Test-Path -LiteralPath $claude) -and ((Get-Content -LiteralPath $claude -Raw).Trim() -ne '@AGENTS.md')) {
  $errors.Add('CLAUDE.md must contain only @AGENTS.md')
}
if ((Test-Path -LiteralPath $gemini) -and ((Get-Content -LiteralPath $gemini -Raw).Trim() -ne '@AGENTS.md')) {
  $errors.Add('GEMINI.md must contain only @AGENTS.md')
}

# Frontmatter checks for formal documents. README indexes and byte-exact external archives are exempt.
$frontmatterExempt = @(
  'docs/research/competitor/2026-11-29-three-opensource-projects-full-report.md',
  'docs/research/competitor/2026-11-29-three-opensource-projects-review.md'
)
$requiredFrontmatter = @('title','status','owner','created','updated','source','tags')
$allowedStatus = @('draft','active','accepted','archived')
$markdownFiles = @(Get-ChildItem -LiteralPath (Join-Path $root 'docs'),(Join-Path $root '.trae') -Recurse -File -Filter '*.md')
foreach ($file in $markdownFiles) {
  $rel = $file.FullName.Substring($root.Length).TrimStart('\').Replace('\','/')
  if ($rel -match '(^|/)README\.md$' -or $frontmatterExempt -contains $rel) { continue }
  $lines = @(Get-Content -LiteralPath $file.FullName -TotalCount 40 -Encoding UTF8)
  if ($lines.Count -eq 0 -or $lines[0] -ne '---') {
    $errors.Add("Missing frontmatter: $rel")
    continue
  }
  $end = -1
  for ($i = 1; $i -lt $lines.Count; $i++) { if ($lines[$i] -eq '---') { $end = $i; break } }
  if ($end -lt 0) { $errors.Add("Unterminated frontmatter: $rel"); continue }
  $fm = ($lines[1..($end-1)] -join "
")
  foreach ($key in $requiredFrontmatter) {
    if ($fm -notmatch "(?m)^$key\s*:") { $errors.Add("Missing frontmatter key '$key': $rel") }
  }
  $statusMatch = [regex]::Match($fm, '(?m)^status\s*:\s*(\S+)')
  if ($statusMatch.Success -and $allowedStatus -notcontains $statusMatch.Groups[1].Value) {
    $errors.Add("Invalid status '$($statusMatch.Groups[1].Value)': $rel")
  }
}

# Relative Markdown link checks.
$linkPattern = '\]\(\s*(?:<([^>]+)>|([^\s)]+))'
foreach ($file in $markdownFiles) {
  $rel = $file.FullName.Substring($root.Length).TrimStart('\').Replace('\','/')
  if ($frontmatterExempt -contains $rel) { continue }
  $text = Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8
  foreach ($m in [regex]::Matches($text, $linkPattern)) {
    $target = ($m.Groups[1].Value + $m.Groups[2].Value).Trim()
    if (-not $target -or $target -match '^(https?:|mailto:|data:|#)') { continue }
    $clean = ($target -split '#')[0]
    if (-not $clean) { continue }
    $resolved = Join-Path $file.DirectoryName $clean
    if (-not (Test-Path -LiteralPath $resolved)) { $errors.Add("Broken link: $rel -> $target") }
  }
}

# Required baseline files must be tracked by Git. Non-ASCII paths use a direct
# `git ls-files --error-unmatch` fallback so Windows console code pages cannot
# produce false negatives for the native project directory.
$trackedFiles = @(git -c core.quotepath=false ls-files)
foreach ($file in $requiredFiles) {
  if ($trackedFiles -notcontains $file) { $errors.Add("Required file not tracked by Git: $file") }
}

# Current entry points must reference the furnace-fire baseline.
$indexText = Get-Content -LiteralPath (Join-Path $root 'docs/design/INDEX.md') -Raw -Encoding UTF8
$statusText = Get-Content -LiteralPath (Join-Path $root 'docs/project/STATUS.md') -Raw -Encoding UTF8
foreach ($needle in @('game-design/versions/v0.4/meta.md','stories/furnace-fire/versions/v0.1/meta.md')) {
  if ($indexText -notmatch [regex]::Escape($needle)) { $errors.Add("INDEX missing current baseline pointer: $needle") }
}
foreach ($needle in @('game-design v0.4','furnace-fire v0.1')) {
  if ($statusText -notmatch [regex]::Escape($needle)) { $errors.Add("STATUS missing current baseline pointer: $needle") }
}

if ($errors.Count -gt 0) {
  [pscustomobject]@{ ok = $false; errors = $errors.ToArray() } | ConvertTo-Json -Depth 4
  exit 1
}

[pscustomobject]@{
  ok = $true
  root = $root
  required_dirs = $requiredDirs.Count
  required_files = $requiredFiles.Count
  allowed_root_dirs = $allowedRootDirs.Count
  checked_at = (Get-Date).ToString('o')
} | ConvertTo-Json -Depth 4

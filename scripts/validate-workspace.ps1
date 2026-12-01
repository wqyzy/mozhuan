param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = [System.Collections.Generic.List[string]]::new()
$nativeProject = [char]0x9B54 + [char]0x7816

$requiredDirs = @(
  '.workbuddy','.trae','.trae/specs','docs','deep-research-reports',$nativeProject,'docs/project','docs/project/reviews','docs/design','docs/engineering','docs/validation',
  'docs/design/game-design','docs/design/game-design/versions','docs/design/game-design/versions/v0.1','docs/design/game-design/versions/v0.3',
  'docs/design/stories','docs/design/stories/shadow-puppet-apprentice','docs/design/stories/shadow-puppet-apprentice/versions',
  'docs/design/stories/shadow-puppet-apprentice/versions/v0.1','docs/design/analysis','docs/design/templates',
  'docs/research','docs/research/competitor','docs/research/tech-stack','docs/research/platform',
  'docs/research/market','docs/research/competition','docs/operations','docs/templates','game','assets-source','builds',
  'scripts','tests','tools','_temp','_archive'
)
$requiredFiles = @(
  'AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore','.workbuddy/rules.md',
  "$nativeProject/project.config.json","$nativeProject/game.json","$nativeProject/game.js","$nativeProject/icon.png",
  'docs/README.md','docs/project/competition-brief.md','docs/project/directory-standard.md',
  'docs/project/document-management.md','docs/project/workflow.md','docs/project/tech-stack.md',
  'docs/project/roadmap.md','docs/project/decision-log.md','docs/project/risk-register.md','docs/project/STATUS.md',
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
  'docs/engineering/performance-budget.md','docs/validation/test-plan.md',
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
  'docs/operations/submission-checklist.md','game/README.md','assets-source/asset-register.md',
  'assets-source/licenses.md','builds/README.md','scripts/validate-workspace.ps1'
)
$allowedRootFiles = @('AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore')
$allowedRootDirs = @('.workbuddy','.trae','docs','deep-research-reports','game',$nativeProject,'assets-source','builds','scripts','tests','tools','_temp','_archive')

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

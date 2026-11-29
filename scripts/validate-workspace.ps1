param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$errors = [System.Collections.Generic.List[string]]::new()

$requiredDirs = @(
  '.workbuddy','docs','docs/project','docs/design','docs/engineering','docs/validation',
  'docs/research','docs/operations','docs/templates','game','assets-source','builds',
  'scripts','tests','tools','_temp','_archive'
)
$requiredFiles = @(
  'AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore','.workbuddy/rules.md',
  'docs/README.md','docs/project/competition-brief.md','docs/project/directory-standard.md',
  'docs/project/document-management.md','docs/project/workflow.md','docs/project/tech-stack.md',
  'docs/project/roadmap.md','docs/project/decision-log.md','docs/project/risk-register.md',
  'docs/design/game-design-document.md','docs/engineering/architecture.md',
  'docs/engineering/coding-standards.md','docs/engineering/build-release.md',
  'docs/engineering/performance-budget.md','docs/validation/test-plan.md',
  'docs/validation/acceptance-checklist.md','docs/research/sources.md',
  'docs/operations/submission-checklist.md','game/README.md','assets-source/asset-register.md',
  'assets-source/licenses.md','builds/README.md','scripts/validate-workspace.ps1'
)
$allowedRootFiles = @('AGENTS.md','README.md','CLAUDE.md','GEMINI.md','.gitignore')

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
  checked_at = (Get-Date).ToString('o')
} | ConvertTo-Json -Depth 4

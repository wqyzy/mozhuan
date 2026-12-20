# 2026-12-19 本地电脑网页版预览启动器：不需要 GitHub 或外网，直接在本机打开 Web 正式版。
# 用法：双击 scripts\启动电脑网页预览.cmd，或运行本脚本。关闭窗口/Ctrl+C 即停止预览。
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$site = Join-Path $root "builds\v0.1.5-web"
if (-not (Test-Path (Join-Path $site "index.html"))) {
  $site = Join-Path $root "builds\v0.1.4-web"
}
if (-not (Test-Path (Join-Path $site "index.html"))) {
  $site = Join-Path $root "builds\v0.1.3-web"
}
if (-not (Test-Path (Join-Path $site "index.html"))) {
  $site = Join-Path $root "builds\v0.1.2-web"
}
if (-not (Test-Path (Join-Path $site "index.html"))) {
  $site = Join-Path $root "builds\v0.1.1-web"
}
if (-not (Test-Path (Join-Path $site "index.html"))) {
  $site = Join-Path $root "game\build\web-mobile"
}
if (-not (Test-Path (Join-Path $site "index.html"))) {
  Write-Host "找不到 Web 正式版文件（builds\v0.1.5-web、builds\v0.1.4-web、builds\v0.1.3-web、builds\v0.1.2-web、builds\v0.1.1-web 或 game\build\web-mobile）。"
  Read-Host "按回车键退出"
  exit 1
}
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) {
  Write-Host "本机未找到 Python，无法启动本地预览服务，请联系 AI 处理。"
  Read-Host "按回车键退出"
  exit 1
}
function Test-LocalPort([int]$p) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $async = $client.BeginConnect("127.0.0.1", $p, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne(250)
    $connected = $ok -and $client.Connected
    $client.Close()
    return $connected
  } catch { return $false }
}
$port = 8787
while ($port -le 8795) {
  if (-not (Test-LocalPort $port)) { break }
  try {
    $existing = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port/index.html" -TimeoutSec 2
    if ($existing.StatusCode -eq 200) {
      Write-Host "本地预览已在运行：http://127.0.0.1:$port/"
      Start-Process "http://127.0.0.1:$port/"
      Start-Sleep -Seconds 2
      exit 0
    }
  } catch {}
  $port++
}
if ($port -gt 8795) {
  Write-Host "端口 8787-8795 都被占用，无法启动本地预览。"
  Read-Host "按回车键退出"
  exit 1
}
$lan = $null
try {
  $lan = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
    Select-Object -First 1 -ExpandProperty IPAddress
} catch {}
Write-Host "=============================================="
Write-Host "  炉火不熄 · 本地电脑网页预览"
Write-Host "  本机浏览器打开：  http://127.0.0.1:$port/"
if ($lan) { Write-Host "  同 WiFi 手机打开： http://${lan}:$port/  （需防火墙允许）" }
Write-Host "  保持本窗口开启；关闭窗口或按 Ctrl+C 停止预览"
Write-Host "=============================================="
Start-Process "http://127.0.0.1:$port/"
& $python.Source -m http.server $port --bind 0.0.0.0 --directory "$site"

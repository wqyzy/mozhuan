param(
  [ValidateSet("Start", "Collect")]
  [string]$Mode = "Start",
  [string]$EvidenceDir = ""
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($EvidenceDir)) {
  $EvidenceDir = Join-Path $ProjectRoot "docs/validation/evidence/2026-12-08-scene-orders/real-device"
}
New-Item -ItemType Directory -Force -Path $EvidenceDir | Out-Null

$adb = $null
$command = Get-Command adb -ErrorAction SilentlyContinue
if ($command) {
  $adb = $command.Source
} else {
  $candidates = @(
    "$env:LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe",
    "D:/cctest/bili-tv/platform-tools/adb.exe",
    "D:/app_test/devtool/微信web开发者工具/bin/adb-win/adb.exe"
  )
  $adb = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $adb) {
  throw "adb not found. Connect an Android device and install platform-tools, then retry."
}

$devices = & $adb devices
$online = $devices | Where-Object { $_ -match "\sdevice$" }
if (-not $online) {
  throw "No online Android device found. Enable USB debugging and authorize this computer."
}

$deviceInfo = & $adb shell "getprop ro.product.manufacturer; getprop ro.product.model; getprop ro.build.version.release; getprop ro.build.version.sdk; wm size; wm density"
$deviceInfo | Set-Content -Path (Join-Path $EvidenceDir "device-info.txt") -Encoding UTF8

if ($Mode -eq "Start") {
  & $adb logcat -c
  $logcat = Start-Process -FilePath $adb -ArgumentList @("logcat", "-v", "threadtime") -RedirectStandardOutput (Join-Path $EvidenceDir "logcat.txt") -RedirectStandardError (Join-Path $EvidenceDir "logcat.stderr.txt") -PassThru
  $logcat.Id | Set-Content -Path (Join-Path $EvidenceDir "logcat.pid") -Encoding ASCII
  & $adb shell "rm -f /sdcard/furnace-fire-30min.mp4"
  $record = Start-Process -FilePath $adb -ArgumentList @("shell", "screenrecord", "--time-limit", "1800", "/sdcard/furnace-fire-30min.mp4") -RedirectStandardOutput (Join-Path $EvidenceDir "screenrecord.stdout.txt") -RedirectStandardError (Join-Path $EvidenceDir "screenrecord.stderr.txt") -PassThru
  $record.Id | Set-Content -Path (Join-Path $EvidenceDir "screenrecord.pid") -Encoding ASCII
  [pscustomobject]@{
    ok = $true
    mode = "Start"
    evidenceDir = $EvidenceDir
    logcatPid = $logcat.Id
    screenrecordPid = $record.Id
    next = "Run the real-device checklist, then run this script with -Mode Collect."
  } | ConvertTo-Json
} else {
  $logcatPidFile = Join-Path $EvidenceDir "logcat.pid"
  if (Test-Path $logcatPidFile) {
    $logcatPid = [int](Get-Content -Path $logcatPidFile -Raw)
    Stop-Process -Id $logcatPid -ErrorAction SilentlyContinue
  }
  & $adb pull /sdcard/furnace-fire-30min.mp4 (Join-Path $EvidenceDir "furnace-fire-30min.mp4")
  & $adb shell "dumpsys meminfo" | Set-Content -Path (Join-Path $EvidenceDir "meminfo.txt") -Encoding UTF8
  & $adb shell "dumpsys gfxinfo" | Set-Content -Path (Join-Path $EvidenceDir "gfxinfo.txt") -Encoding UTF8
  [pscustomobject]@{
    ok = $true
    mode = "Collect"
    evidenceDir = $EvidenceDir
    files = @("device-info.txt", "logcat.txt", "furnace-fire-30min.mp4", "meminfo.txt", "gfxinfo.txt")
  } | ConvertTo-Json
}

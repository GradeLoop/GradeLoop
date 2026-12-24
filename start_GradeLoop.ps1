# GradeLoop starter for Windows (start_GradeLoop.cmd runs it). Windows PowerShell 5.1, part of every Windows 10 and 11,
# does the two jobs Python does in the macOS and Linux starters, so nothing needs to be installed:
#   1. remove any file in lib\ that lib_sources.json does not list (an earlier release's library, after an update);
#      the first time only, fetch the outside libraries the pages run on into lib\, each file checked against the
#      SHA-256 in lib_sources.json (the same list get_libraries.py uses);
#   2. serve this folder to this computer's own browser only, at http://127.0.0.1:8765/ (the address is reachable
#      from this computer alone; nothing is sent anywhere).
# Close this window to stop GradeLoop.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"          # the progress bar makes downloads very slow in Windows PowerShell
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Lib = Join-Path $Root "lib"
$Port = 8765
try { $Host.UI.RawUI.WindowTitle = "GradeLoop (close this window to stop)" } catch { }

function Say($t) { Write-Host $t }
function Stop-With($t) { Write-Host ""; Write-Host $t -ForegroundColor Red; Write-Host ""; Read-Host "Press Enter to close" | Out-Null; exit 1 }
function Sha($path) { (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash.ToLower() }
$Sep = [IO.Path]::DirectorySeparatorChar
function LibPath($rel) { Join-Path $Lib ($rel.Replace("/", $Sep)) }

# ------------------------------------------------------------------ 1 the libraries
$sources = Get-Content -Raw -LiteralPath (Join-Path $Root "lib_sources.json") | ConvertFrom-Json
# Files under lib\ that lib_sources.json does not list, such as an earlier release's pdf.js, are removed before anything
# is fetched, each one named; lib\README.md is GradeLoop's own and stays; nothing outside lib\ is touched. One rule in two
# languages: get_libraries.py (KEEP, unlisted) does the same on macOS and Linux; tests/check_lib_cleanup.py checks both.
# Links and junctions inside lib\ are neither followed nor removed, so the walk cannot leave lib\.
$listed = @{ "README.md" = $true }
foreach ($s in $sources) { foreach ($f in $s.files) { $listed[$f.path] = $true } }
function LibFiles($dir) {
  foreach ($i in Get-ChildItem -LiteralPath $dir -Force) {
    if ($i.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
    if ($i.PSIsContainer) { LibFiles $i.FullName } else { $i }
  }
}
if (Test-Path -LiteralPath $Lib -PathType Container) {
  $libFull = $Lib.TrimEnd($Sep) + $Sep
  foreach ($file in @(LibFiles $Lib)) {
    $rel = $file.FullName.Substring($libFull.Length).Replace($Sep, "/")
    if (-not $listed.ContainsKey($rel)) {
      Remove-Item -LiteralPath $file.FullName -Force
      Say ("removed  lib\" + $rel.Replace("/", "\") + "  (not in lib_sources.json)")
    }
  }
}
$total = 0; $missing = @()
foreach ($s in $sources) {
  $need = @()
  foreach ($f in $s.files) {
    $total++
    $p = LibPath $f.path
    if (-not ((Test-Path -LiteralPath $p -PathType Leaf) -and ((Sha $p) -eq $f.sha256))) { $need += $f }
  }
  if ($need.Count) { $missing += [pscustomobject]@{ source = $s; need = $need } }
}
if ($missing.Count) {
  Say "GradeLoop is fetching the libraries its pages run on (the first time only; about 40 MB)."
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ("gradeloop_" + [Guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory -Path $tmp | Out-Null
  $failed = @()
  try {
    foreach ($m in $missing) {
      $s = $m.source
      Say ("download " + $s.name)
      $dl = Join-Path $tmp "download"
      try { Invoke-WebRequest -UseBasicParsing -Uri $s.url -OutFile $dl -UserAgent "GradeLoop-start" -TimeoutSec 300 }
      catch { $failed += ($s.url + ": " + $_.Exception.Message); continue }
      $ex = $null
      foreach ($f in $m.need) {
        if ($null -eq $f.member) { $src = $dl }
        else {
          if ($null -eq $ex) {                                    # an npm or GitHub archive (.tgz, .tar.gz): unpack it once
            $ex = Join-Path $tmp ("x" + [Guid]::NewGuid().ToString("N")); New-Item -ItemType Directory -Path $ex | Out-Null
            & tar -xzf $dl -C $ex 2>$null
            if ($LASTEXITCODE -ne 0) { $failed += ($s.url + ": the download could not be unpacked"); break }
          }
          $src = Join-Path $ex ($f.member.Replace("/", $Sep))
          if (-not (Test-Path -LiteralPath $src -PathType Leaf)) { $failed += ("lib/" + $f.path + ": " + $f.member + " is not in the download"); continue }
        }
        if ((Sha $src) -ne $f.sha256) { $failed += ("lib/" + $f.path + ": SHA-256 does not match; not saved"); continue }
        $dst = LibPath $f.path
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
        Copy-Item -LiteralPath $src -Destination ($dst + ".part") -Force
        Move-Item -LiteralPath ($dst + ".part") -Destination $dst -Force
        Say ("saved    lib/" + $f.path)
      }
      Remove-Item -LiteralPath $dl -Force -ErrorAction SilentlyContinue
    }
  } finally { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue }
  if ($failed.Count) {
    Say ""; Say "Not done:"; foreach ($x in $failed) { Say ("  " + $x) }
    Stop-With "The libraries could not be fetched. Check the internet connection and start GradeLoop again; files already fetched are kept."
  }
  Say ("lib\ is complete: " + $total + " files, each checked against its SHA-256.")
}

# ------------------------------------------------------------------ 2 serve this folder to this computer only
$types = @{ ".html" = "text/html; charset=utf-8"; ".htm" = "text/html; charset=utf-8"; ".js" = "text/javascript; charset=utf-8";
  ".mjs" = "text/javascript; charset=utf-8"; ".css" = "text/css; charset=utf-8"; ".json" = "application/json";
  ".md" = "text/markdown; charset=utf-8"; ".txt" = "text/plain; charset=utf-8"; ".csv" = "text/csv; charset=utf-8";
  ".svg" = "image/svg+xml"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".jpeg" = "image/jpeg"; ".gif" = "image/gif"; ".ico" = "image/x-icon";
  ".pdf" = "application/pdf"; ".wasm" = "application/wasm"; ".woff2" = "font/woff2"; ".woff" = "font/woff"; ".ttf" = "font/ttf";
  ".zip" = "application/zip"; ".whl" = "application/zip"; ".tex" = "text/plain; charset=utf-8"; ".py" = "text/plain; charset=utf-8"; ".docx" = "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }

function Open-Port { try { $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port); $l.Start(); return $l } catch { return $null } }
$listener = Open-Port
if (-not $listener) {
  # The port is taken. Usually it is GradeLoop itself, left running in a window behind this one: find out which.
  $url = "http://127.0.0.1:" + $Port + "/index.html"
  $info = $null
  try { $info = (Invoke-WebRequest -UseBasicParsing -Uri ("http://127.0.0.1:" + $Port + "/__gradeloop") -TimeoutSec 5).Content } catch { }
  $otherFolder = $null; $otherPid = $null
  if ($info) { foreach ($l in ($info -split "`n")) { if ($l -like "folder=*") { $otherFolder = $l.Substring(7).Trim() }; if ($l -like "pid=*") { $otherPid = [int]$l.Substring(4).Trim() } } }
  $owner = $null
  try { $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -First 1; $owner = Get-Process -Id $c.OwningProcess -ErrorAction Stop } catch { }
  if ($otherFolder -and ($otherFolder.TrimEnd($Sep) -eq $Root.TrimEnd($Sep))) {
    Say "GradeLoop is already running from this folder, in another window. Its start page opens now."
    if ($env:GRADELOOP_NO_BROWSER -ne "1") { Start-Process $url }; Start-Sleep -Seconds 4; exit 0
  }
  if ($otherFolder) { $what = "GradeLoop from another folder is running in another window:`n  " + $otherFolder; $stopId = $otherPid }
  elseif ($owner -and $owner.ProcessName -match "^(python|pythonw|py)$") { $what = "An earlier GradeLoop, started with Python, is running in another window."; $stopId = $owner.Id }
  else { $who = ""; if ($owner) { $who = " (" + $owner.ProcessName + ")" }
         Stop-With ("Another program" + $who + " is using port " + $Port + ", which GradeLoop needs. Close that program, or restart the computer, and start GradeLoop again.") }
  Say $what
  $a = Read-Host "Type S and press Enter to stop it and start GradeLoop from this folder; or just press Enter to keep it and close this window"
  if ($a -notmatch "^\s*[sS]") { exit 0 }
  try { Stop-Process -Id $stopId -Force -ErrorAction Stop } catch { }
  for ($k = 0; $k -lt 10 -and -not $listener; $k++) { Start-Sleep -Milliseconds 500; $listener = Open-Port }
  if (-not $listener) { Stop-With ("Port " + $Port + " is still in use. Restart the computer and start GradeLoop again.") }
}

$rootFull = [IO.Path]::GetFullPath($Root).TrimEnd($Sep) + $Sep

# Each connection is answered in its own runspace, so that a browser holding a connection open does not hold up the rest.
$handler = {
  param($client, $Root, $rootFull, $types, $Sep, $MainPid, $Port)
  $ascii = [Text.Encoding]::ASCII
  function Head($stream, $status, $type, $length) {
    $h = "HTTP/1.1 " + $status + "`r`nContent-Type: " + $type + "`r`nContent-Length: " + $length +
         "`r`nCache-Control: no-store`r`nX-Content-Type-Options: nosniff`r`nConnection: close`r`n`r`n"
    $b = $ascii.GetBytes($h); $stream.Write($b, 0, $b.Length)
  }
  function Plain($stream, $status, $text, $head) { $b = $ascii.GetBytes($text); Head $stream $status "text/plain; charset=utf-8" $b.Length; if (-not $head) { $stream.Write($b, 0, $b.Length) } }
  try {
    $client.ReceiveTimeout = 30000; $client.SendTimeout = 120000
    $stream = $client.GetStream()
    $reader = New-Object IO.StreamReader($stream, $ascii, $false, 8192, $true)
    $line = $reader.ReadLine()
    if ($null -eq $line) { return }
    $hosts = @()                                                          # of the request headers only Host is needed
    while ($true) { $hl = $reader.ReadLine(); if ($null -eq $hl -or $hl -eq "") { break }; if ($hl -match "^Host:") { $hosts += $hl.Substring(5).Trim() } }
    # A request is answered only when its Host header names this computer, at this port: a website open in the same browser
    # that points a name of its own at 127.0.0.1 (DNS rebinding) gets 403 and nothing else, whatever it asks for.
    $hostOk = $false
    if ($hosts.Count -eq 1) { foreach ($n in "127.0.0.1", "localhost") { if ([string]::Equals($hosts[0], ($n + ":" + $Port), [StringComparison]::OrdinalIgnoreCase)) { $hostOk = $true } } }
    if (-not $hostOk) { Head $stream "403 Forbidden" "text/plain; charset=utf-8" 0; return }
    $parts = $line.Split(" ")
    $method = $parts[0]; $head = ($method -eq "HEAD")
    if ($parts.Count -lt 2 -or ($method -ne "GET" -and -not $head)) { Plain $stream "405 Method Not Allowed" "Only GET" $false; return }
    $path = [Uri]::UnescapeDataString($parts[1].Split("?")[0].Split("#")[0])
    if ($path -eq "/__gradeloop") { Plain $stream "200 OK" ("folder=" + $Root + "`npid=" + $MainPid + "`n") $head; return }   # for a second starter
    if ($path.EndsWith("/")) { $path += "index.html" }
    $full = [IO.Path]::GetFullPath((Join-Path $Root ($path.TrimStart("/").Replace("/", $Sep))))
    if (-not $full.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -or -not [IO.File]::Exists($full)) { Plain $stream "404 Not Found" "Not found" $head; return }
    $type = $types[[IO.Path]::GetExtension($full).ToLower()]; if (-not $type) { $type = "application/octet-stream" }
    $fs = [IO.File]::OpenRead($full)
    try { Head $stream "200 OK" $type $fs.Length; if (-not $head) { $fs.CopyTo($stream) } } finally { $fs.Dispose() }
  } catch { } finally { $client.Close() }
}
$pool = [RunspaceFactory]::CreateRunspacePool(1, 16); $pool.Open()
$jobs = New-Object System.Collections.ArrayList

Say ""
Say ("GradeLoop is running at http://127.0.0.1:" + $Port + "/ for this computer only.")
Say "Leave this window open while you use GradeLoop; close it to stop GradeLoop."
if ($env:GRADELOOP_NO_BROWSER -ne "1") { Start-Process ("http://127.0.0.1:" + $Port + "/index.html") }

while ($true) {
  $client = $listener.AcceptTcpClient()
  $ps = [PowerShell]::Create(); $ps.RunspacePool = $pool
  [void]$ps.AddScript($handler).AddArgument($client).AddArgument($Root).AddArgument($rootFull).AddArgument($types).AddArgument($Sep).AddArgument($PID).AddArgument($Port)
  [void]$jobs.Add(@{ ps = $ps; h = $ps.BeginInvoke() })
  for ($i = $jobs.Count - 1; $i -ge 0; $i--) { $j = $jobs[$i]; if ($j.h.IsCompleted) { try { $j.ps.EndInvoke($j.h) } catch { }; $j.ps.Dispose(); $jobs.RemoveAt($i) } }
}

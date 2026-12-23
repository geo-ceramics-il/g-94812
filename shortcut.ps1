# Desktop shortcut that opens the app in its own window with Chrome or Edge.
$dest = Join-Path $env:LOCALAPPDATA 'GeoCeramics'
$browser = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { exit 1 }
$url = ([Uri](Join-Path $dest 'index.html')).AbsoluteUri
$s = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'GEO Ceramics.lnk'))
$s.TargetPath = $browser
$s.Arguments = "--app=`"$url`""
$s.IconLocation = Join-Path $dest 'icons\geo.ico'
$s.WorkingDirectory = $dest
$s.Save()

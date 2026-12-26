$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force SimChallenge | Out-Null
if (!(Test-Path lib/lib/net462)) {
 Invoke-WebRequest https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg -OutFile wv.zip
 Expand-Archive wv.zip lib -Force
}
Copy-Item lib/lib/net462/Microsoft.Web.WebView2.Core.dll,lib/lib/net462/Microsoft.Web.WebView2.WinForms.dll,lib/runtimes/win-x64/native/WebView2Loader.dll,lib/LICENSE.txt,lib/NOTICE.txt SimChallenge -Force
Copy-Item app SimChallenge -Recurse -Force
$version=(Get-Content VERSION -Raw).Trim()
if ($version -notmatch '^\d+\.\d+\.\d+$') {throw 'Invalid VERSION'}
Set-Content lib\Version.cs ('[assembly:System.Reflection.AssemblyVersion("'+$version+'.0")]')
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /win32icon:cup.ico /platform:x64 /codepage:65001 /out:SimChallenge/SimChallenge.exe /reference:System.Net.Http.dll /reference:System.Web.Extensions.dll /reference:SimChallenge/Microsoft.Web.WebView2.Core.dll /reference:SimChallenge/Microsoft.Web.WebView2.WinForms.dll Host.cs Updater.cs lib\Version.cs
if ($LASTEXITCODE) {throw "Build failed"}
Compress-Archive SimChallenge/* SimChallenge-Windows.zip -Force
if (!(Test-Path lib/inno/tools/ISCC.exe)) {
 Invoke-WebRequest https://api.nuget.org/v3-flatcontainer/tools.innosetup/6.7.3/tools.innosetup.6.7.3.nupkg -OutFile lib/inno.zip -UseBasicParsing
 Expand-Archive lib/inno.zip lib/inno -Force
}
& lib/inno/tools/ISCC.exe /Qp "/DVersion=$version" setup.iss
if ($LASTEXITCODE) {throw 'Installer build failed'}


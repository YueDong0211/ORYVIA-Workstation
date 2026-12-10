[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$OutputDirectory,
    [string]$SdkPackage
)
# Builds the WP-40 bridge probe (BridgeProbe.exe) into OutputDirectory. It is a spike tool,
# not part of the installer. Same WebView2 SDK pin and compiler as build.ps1.
$ErrorActionPreference='Stop'
$version='1.0.4314.35'
$digest='90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4'
$destination=[IO.Path]::GetFullPath($OutputDirectory)
[IO.Directory]::CreateDirectory($destination) | Out-Null
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler -PathType Leaf)){throw 'Install .NET Framework 4.8 (x64).'}
if (!$SdkPackage){
    $SdkPackage=Join-Path $env:TEMP "opencode\microsoft.web.webview2.$version.nupkg"
}
if (!(Test-Path -LiteralPath $SdkPackage -PathType Leaf)){
    $SdkPackage=Join-Path $destination 'sdk.nupkg'
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $SdkPackage
}
if ((Get-FileHash -LiteralPath $SdkPackage -Algorithm SHA256).Hash -ne $digest){ throw 'Unexpected WebView2 SDK digest.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead([IO.Path]::GetFullPath($SdkPackage))
try {
    foreach ($item in @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll')){
        $entry=$archive.GetEntry($item)
        if(!$entry){throw "Missing SDK entry $item"}
        [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $destination ([IO.Path]::GetFileName($item))),$true)
    }
} finally {$archive.Dispose()}
$binary=Join-Path $destination 'BridgeProbe.exe'
# /langversion:5 keeps the probe inside C# 5, the language level of the shell.
$arguments=@('/nologo','/target:exe','/platform:x64','/langversion:5','/optimize+','/codepage:65001',"/out:$binary",
    '/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll',
    "/reference:$destination\Microsoft.Web.WebView2.Core.dll","/reference:$destination\Microsoft.Web.WebView2.WinForms.dll",
    "$PSScriptRoot\BridgeProbe.cs")
& $compiler @arguments
if ($LASTEXITCODE -ne 0){throw "Compiler returned $LASTEXITCODE"}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'probe.js') -Destination (Join-Path $destination 'probe.js') -Force
Write-Output $binary

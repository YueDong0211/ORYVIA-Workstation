[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$OutputDirectory,
    [string]$SdkPackage,
    [string]$BackendDirectoryName = 'ORYVIA_Workstation_App',
    [switch]$InstallShortcuts,
    # Test configuration only: compiles the --test-copy switch and the test title in (/define:TEST_COPY). Never for a release.
    [switch]$TestCopy
)
$ErrorActionPreference='Stop'
$env:PSModulePath = [IO.Path]::Combine($PSHOME,'Modules')
$version='1.0.4314.35'
$digest='90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4'
$destination=[IO.Path]::GetFullPath($OutputDirectory)
$support=Join-Path $destination 'ORYVIA_Desktop'
[IO.Directory]::CreateDirectory($support) | Out-Null
if ([string]::IsNullOrWhiteSpace($BackendDirectoryName) -or $BackendDirectoryName -in '.','..' -or $BackendDirectoryName -ne [IO.Path]::GetFileName($BackendDirectoryName)){ throw 'Use one local directory name for the workstation backend.' }
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler -PathType Leaf)){throw 'Install .NET Framework 4.8 (x64).'}
$scratch=[IO.Path]::Combine([IO.Path]::GetTempPath(),'oryvia-desktop-'+[Guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($scratch) | Out-Null
try {
    if (!$SdkPackage){
        $SdkPackage=Join-Path $scratch 'sdk.nupkg'
        Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $SdkPackage
    }
    if ((Get-FileHash -LiteralPath $SdkPackage -Algorithm SHA256).Hash -ne $digest){ throw 'Unexpected WebView2 SDK digest.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive=[IO.Compression.ZipFile]::OpenRead([IO.Path]::GetFullPath($SdkPackage))
    try {
        foreach ($item in @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt')){
            $entry=$archive.GetEntry($item)
            if(!$entry){throw "Missing SDK entry $item"}
            $name=if($item -eq 'LICENSE.txt'){'WebView2-LICENSE.txt'}else{[IO.Path]::GetFileName($item)}
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $scratch $name),$true)
        }
    } finally {$archive.Dispose()}
    $exeName='ORYVIA.Workstation.exe'
    $binary=Join-Path $scratch $exeName
    $arguments=@('/nologo','/target:winexe','/platform:x64','/langversion:5','/optimize+','/codepage:65001',"/out:$binary","/win32manifest:$PSScriptRoot\app.manifest","/win32icon:$PSScriptRoot\oryvia.ico",'/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll',"/reference:$scratch\Microsoft.Web.WebView2.Core.dll","/reference:$scratch\Microsoft.Web.WebView2.WinForms.dll","$PSScriptRoot\Program.cs","$PSScriptRoot\Backend.cs","$PSScriptRoot\DesktopWindow.cs")
    $arguments += @("$PSScriptRoot\WorkspaceFrame.cs","$PSScriptRoot\StartupSplash.cs","$PSScriptRoot\PipeBridge.cs","$PSScriptRoot\PageBridge.cs","$PSScriptRoot\SelfTest.cs","$PSScriptRoot\Attention.cs",
                    "/resource:$PSScriptRoot\oryvia.ico,Oryvia.Desktop.BrandIcon",
                    "/resource:$PSScriptRoot\selftest.js,Oryvia.Desktop.SelfTestScript",
                    '/reference:System.Management.dll')
    $citation = Get-Content -LiteralPath (Join-Path $PSScriptRoot '..\..\CITATION.cff') -Raw
    $release = [regex]::Match($citation, '(?m)^version: (\d+\.\d+\.\d+\.\d+)\s*$').Groups[1].Value
    if (!$release) { throw 'The workstation citation must declare a four-part release version.' }
    $versionSource = Join-Path $scratch 'Version.cs'
    [IO.File]::WriteAllText($versionSource, ('[assembly:System.Reflection.AssemblyFileVersion("{0}")]' -f $release) + [Environment]::NewLine + ('[assembly:System.Reflection.AssemblyInformationalVersion("{0}")]' -f $release))
    $arguments += $versionSource
    if ($TestCopy){ $arguments += '/define:TEST_COPY' }
    & $compiler @arguments
    if ($LASTEXITCODE -ne 0){throw "Compiler returned $LASTEXITCODE"}
    foreach($name in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','WebView2-LICENSE.txt')){
        Copy-Item -LiteralPath (Join-Path $scratch $name) -Destination (Join-Path $support $name) -Force
    }
    # No byte-order mark: the .cmd launchers read this file with set /p.
    [IO.File]::WriteAllText((Join-Path $support 'backend.txt'),$BackendDirectoryName,(New-Object Text.UTF8Encoding $false))
    # Release check: the test switch, its title and the off-screen placement must not be in a release executable.
    # Strings in the .NET user-string heap are UTF-16; member names in the metadata are ASCII.
    if (-not $TestCopy){
        $image=[IO.File]::ReadAllBytes($binary)
        $forbidden=@(
            @{Text='--test-copy';Bytes=[Text.Encoding]::Unicode.GetBytes('--test-copy')},
            @{Text=([string]::new([char[]]@(0x6D4B,0x8BD5,0x526F,0x672C)));Bytes=[Text.Encoding]::Unicode.GetBytes([string]::new([char[]]@(0x6D4B,0x8BD5,0x526F,0x672C)))},
            @{Text='OffScreen';Bytes=[Text.Encoding]::ASCII.GetBytes('OffScreen')},
            @{Text='ShowWithoutActivation';Bytes=[Text.Encoding]::ASCII.GetBytes('ShowWithoutActivation')}
        )
        foreach($item in $forbidden){
            $needle=[byte[]]$item.Bytes;$found=$false
            for($i=0;$i -le $image.Length-$needle.Length -and -not $found;$i++){
                $j=0;while($j -lt $needle.Length -and $image[$i+$j] -eq $needle[$j]){$j++}
                if($j -eq $needle.Length){$found=$true}
            }
            if($found){throw "Release build check failed: the release executable contains '$($item.Text)'. The test switch must not ship."}
        }
        Write-Output 'Release check passed: no test switch, test title or off-screen placement in the executable.'
    }
    Copy-Item -LiteralPath $binary -Destination (Join-Path $destination $exeName) -Force
    if ($InstallShortcuts){
        if(!(Test-Path -LiteralPath (Join-Path (Join-Path $destination $BackendDirectoryName) 'START_SOURCE.ps1') -PathType Leaf)){throw 'The installed workstation backend was not found.'}
        $ws=New-Object -ComObject WScript.Shell
        foreach($folder in @([Environment]::GetFolderPath('Programs'),[Environment]::GetFolderPath('DesktopDirectory'))){
            if(!$folder){throw 'The user shortcut folder is unavailable.'}
            $link=$ws.CreateShortcut((Join-Path $folder 'ORYVIA Workstation.lnk'))
            $link.TargetPath=Join-Path $destination $exeName
            $link.WorkingDirectory=$destination
            $link.IconLocation=(Join-Path $destination $exeName)+',0'
            $link.Description='ORYVIA local research workstation'
            $link.Save()
        }
    }
    Write-Output (Join-Path $destination $exeName)
} finally {
    $actual=(Get-Item -LiteralPath $scratch).FullName
    $tempRoot=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')+'\'
    if ($actual.StartsWith($tempRoot,[StringComparison]::OrdinalIgnoreCase) -and [IO.Path]::GetFileName($actual) -match '^oryvia-desktop-[a-f0-9]{32}$'){
        Remove-Item -LiteralPath $actual -Force -Recurse
    }
}

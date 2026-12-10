#requires -Version 5.1
# Run in a disposable Windows VM with no existing current-user ORYVIA registration.
[CmdletBinding()]
param([string]$Companion,
      [Parameter(Mandatory=$true)][string]$Setup,
      [Parameter(Mandatory=$true)][string]$Scratch,
      [switch]$Bundled,
      [string]$OfflineWheelCache,
      [string]$UpgradeFromSetup)
$ErrorActionPreference='Stop'
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{71B25A85-CA35-499D-8B21-FCA129398347}_is1'
if (Test-Path -LiteralPath $key) { throw 'Use an isolated Windows user with no existing ORYVIA registration.' }
if (Test-Path -LiteralPath $Scratch) { throw 'Use a new empty test directory.' }
$null=New-Item -ItemType Directory -Path $Scratch -ErrorAction Stop
$root=Join-Path $Scratch 'Installed ORYVIA'
$setupArgs='/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR="'+$root+'"'
if ($OfflineWheelCache) {
    $resolvedCache=(Get-Item -LiteralPath $OfflineWheelCache -ErrorAction Stop).FullName
    $setupArgs+=' /OFFLINE=1 /WHEELCACHE="'+$resolvedCache+'"'
}
if ($UpgradeFromSetup) {
    $prior=Start-Process -FilePath $UpgradeFromSetup -ArgumentList $setupArgs -PassThru -Wait -WindowStyle Hidden
    if ($prior.ExitCode -ne 0 -or (Get-ItemProperty -LiteralPath $key -ErrorAction Stop).DisplayVersion -ne '2026.12.10.7') { throw 'Could not install the historic 2026.12.10.7 edition for the upgrade test.' }
    $upgradeStudy=Join-Path $root 'ORYVIA_Workstation_App\workspace_data\prior-release-study.tsv'
    $null=New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($upgradeStudy))
    [IO.File]::WriteAllText($upgradeStudy,"sample_id`ttrait`nsample01`t2.75")
    $upgradeHash=(Get-FileHash -LiteralPath $upgradeStudy).Hash
}
$p=Start-Process -FilePath $Setup -ArgumentList $setupArgs -PassThru -Wait -WindowStyle Hidden
if ($p.ExitCode -ne 0 -or !(Test-Path -LiteralPath $key)) { throw "Registered setup failed ($($p.ExitCode))." }
if ($UpgradeFromSetup) {
    if ((Get-ItemProperty -LiteralPath $key).DisplayVersion -ne '2026.12.10.8' -or (Get-FileHash -LiteralPath $upgradeStudy).Hash -ne $upgradeHash) { throw 'Upgrade did not retain the old project or register version .8.' }
    Write-Output 'Verified the registered .7 to .8 upgrade and retained study.'
}
if ($Bundled) {
    $Companion=$root
    $group=Join-Path ([Environment]::GetFolderPath('Programs')) 'ORYVIA Public Workstation'
    $links=@{'Clear ORYVIA cache.lnk'='Clear-ORYVIA-Cache.cmd';'Uninstall ORYVIA Workstation.lnk'='Uninstall-ORYVIA-Workstation.cmd'}
    $shortcuts=New-Object -ComObject WScript.Shell
    foreach ($name in $links.Keys) {
        $linkPath=Join-Path $group $name
        $expected=Join-Path $root $links[$name]
        if (!(Test-Path -LiteralPath $linkPath) -or !(Test-Path -LiteralPath $expected)) { throw "Missing installed menu entry: $name" }
        $shortcut=$shortcuts.CreateShortcut($linkPath)
        if ($shortcut.TargetPath -ine $expected -or $shortcut.WorkingDirectory -ine $root -or $shortcut.Arguments) { throw "Incorrect Start menu shortcut: $name" }
    }
    Write-Output 'Verified both installed Start menu maintenance shortcuts and their targets.'
}
if (!$Companion) { throw 'Use -Bundled for installed commands or specify a maintenance companion directory.' }
$tool=Join-Path $Companion 'Manage-ORYVIA-Workstation.ps1'
$shell=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
function Invoke-Maintenance([string]$Mode,[bool]$ExpectSuccess=$true) {
    $cmd=@('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',$tool,'-Action',$Mode)
    if ($Mode -eq 'Uninstall') { $cmd += '-Silent' }
    $saved=$ErrorActionPreference
    try { $ErrorActionPreference='Continue'; $text=@(& $shell @cmd 2>&1); $exit=$LASTEXITCODE }
    finally { $ErrorActionPreference=$saved }
    Write-Output ($text | Out-String)
    if (($exit -eq 0) -ne $ExpectSuccess) { throw "Maintenance test failed for $Mode with exit code $exit." }
}
$hash=[Security.Cryptography.SHA256]::Create()
try { $installKey=[BitConverter]::ToString($hash.ComputeHash([Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))).Replace('-','').ToLowerInvariant() }
finally { $hash.Dispose() }
$profile=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('ORYVIA\Desktop\'+$installKey.Substring(0,16))
$web=Join-Path $profile 'WebView2\EBWebView'
$cache=Join-Path $web 'Default\Cache'
$exe=Join-Path $root 'ORYVIA.Workstation.exe'
$desktop=Start-Process -FilePath $exe -ArgumentList '--transport http' -PassThru -WindowStyle Hidden
try {
    $limit=[DateTime]::UtcNow.AddSeconds(90)
    do {
        $actual=@(Get-ChildItem -LiteralPath $cache -File -Recurse -ErrorAction SilentlyContinue)
        if ($actual.Count) { break }
        if ($desktop.HasExited) { throw "Desktop exited before creating its WebView2 cache ($($desktop.ExitCode))." }
        Start-Sleep -Milliseconds 500
    } while ([DateTime]::UtcNow -lt $limit)
    if (!$actual.Count) { throw 'The real desktop did not create its WebView2 cache.' }
    Write-Output "Observed $($actual.Count) real browser cache files."
    Invoke-Maintenance Uninstall $false
    if (!(Test-Path -LiteralPath $exe)) { throw 'Uninstall removed the active application.' }
} finally {
    if (!$desktop.HasExited) {
        Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class OryviaTestWindow {
    public delegate bool WindowProc(IntPtr window, IntPtr data);
    [DllImport("user32.dll")] public static extern bool EnumWindows(WindowProc f, IntPtr data);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr GetProp(IntPtr h, string name);
    [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
    public static bool CloseOwnedFrame(int pid, string key) {
        bool sent=false;
        EnumWindows((h,b)=>{uint p;GetWindowThreadProcessId(h,out p);
            if(p==(uint)pid && GetProp(h,"ORYVIA.Workstation.Main."+key)!=IntPtr.Zero)
                sent=PostMessage(h,0x0010,IntPtr.Zero,IntPtr.Zero);
            return !sent;},IntPtr.Zero); return sent;
    }
}
'@
        if (![OryviaTestWindow]::CloseOwnedFrame($desktop.Id,$installKey)) { throw 'Could not identify the installed desktop frame.' }
        if (!$desktop.WaitForExit(30000)) { throw 'Desktop did not close its own frame and worker.' }
    }
    $desktop.Dispose()
}
$study=Join-Path $root 'ORYVIA_Workstation_App\workspace_data\retained-study.tsv'
$external=Join-Path $Scratch 'OutsideData'
$untouched=Join-Path $external 'held-input.tsv'
$preference=Join-Path $profile 'test-preference.txt'
$storage=Join-Path $web 'Default\Local Storage\maint-test.userdata'
$null=New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($study)),$external,([IO.Path]::GetDirectoryName($storage))
foreach ($file in @($study,$untouched,$preference,$storage)) { [IO.File]::WriteAllText($file,'identical before and after maintenance') }
$savedHash=(Get-FileHash -LiteralPath $study).Hash
Invoke-Maintenance Status
$trap=Join-Path $cache 'linked-test-archive'
$null=New-Item -ItemType Junction -Path $trap -Target $external
try {
    Invoke-Maintenance ClearCache $false
    if (!(Test-Path -LiteralPath $untouched)) { throw 'External input changed after the linked-cache test.' }
} finally { [IO.Directory]::Delete($trap,$false) }
Invoke-Maintenance ClearCache
if (Test-Path -LiteralPath $cache) { throw 'Browser cache still present.' }
Invoke-Maintenance ClearCache
# Closing an HTTP desktop deliberately leaves its service available for work
# in progress. This fresh installation has never been given a research job.
$stopScript=Join-Path $root 'stop_workstation.cmd'
& $stopScript
if ($LASTEXITCODE -ne 0) { throw 'The installed HTTP service did not stop cleanly.' }
Invoke-Maintenance Uninstall
if ((Test-Path -LiteralPath $exe) -or (Test-Path -LiteralPath $key)) { throw 'Uninstall failed to remove the application or registration.' }
if ($Bundled) {
    foreach ($name in $links.Keys) {
        if (Test-Path -LiteralPath (Join-Path $group $name)) { throw "Obsolete Start menu entry after uninstall: $name" }
    }
}
if ($UpgradeFromSetup -and (Get-FileHash -LiteralPath $upgradeStudy).Hash -ne $upgradeHash) { throw 'Final uninstall changed the study originally created under .7.' }
foreach ($file in @($study,$untouched,$preference,$storage)) {
    if ((Get-FileHash -LiteralPath $file).Hash -ne $savedHash) { throw "Uninstall or cache cleaning changed $file" }
}
if (!$Bundled) { Invoke-Maintenance Status }
Write-Output 'Native Windows installation, real browser cache, active desktop refusal, linked cache refusal, cache clearing, repeated clearing, silent uninstall and four retained files verified.'

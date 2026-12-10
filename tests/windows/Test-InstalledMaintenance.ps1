#requires -Version 5.1
# Run in a disposable Windows VM with no existing current-user ORYVIA registration.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Companion,
      [Parameter(Mandatory=$true)][string]$Setup,
      [Parameter(Mandatory=$true)][string]$Scratch)
$ErrorActionPreference='Stop'
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{71B25A85-CA35-499D-8B21-FCA129398347}_is1'
if (Test-Path -LiteralPath $key) { throw 'Use an isolated Windows user with no existing ORYVIA registration.' }
if (Test-Path -LiteralPath $Scratch) { throw 'Use a new empty test directory.' }
$null=New-Item -ItemType Directory -Path $Scratch -ErrorAction Stop
$root=Join-Path $Scratch 'Installed ORYVIA'
$setupArgs='/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR="'+$root+'"'
$p=Start-Process -FilePath $Setup -ArgumentList $setupArgs -PassThru -Wait -WindowStyle Hidden
if ($p.ExitCode -ne 0 -or !(Test-Path -LiteralPath $key)) { throw "Registered setup failed ($($p.ExitCode))." }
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
$desktop=Start-Process -FilePath $exe -ArgumentList '--transport pipe' -PassThru -WindowStyle Hidden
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
Invoke-Maintenance Uninstall
if ((Test-Path -LiteralPath $exe) -or (Test-Path -LiteralPath $key)) { throw 'Uninstall failed to remove the application or registration.' }
foreach ($file in @($study,$untouched,$preference,$storage)) {
    if ((Get-FileHash -LiteralPath $file).Hash -ne $savedHash) { throw "Uninstall or cache cleaning changed $file" }
}
Invoke-Maintenance Status
Write-Output 'Native Windows installation, real browser cache, active desktop refusal, linked cache refusal, cache clearing, repeated clearing, silent uninstall and four retained files verified.'

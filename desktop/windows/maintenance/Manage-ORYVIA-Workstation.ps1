#requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateSet('Status','ClearCache','Uninstall')][string]$Action = 'Status',
    [string]$InstallDirectory,
    [switch]$Silent
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This maintenance tool requires Windows.' }
if ($Silent -and $Action -ne 'Uninstall') { throw 'Use -Silent only with -Action Uninstall.' }

function Resolve-LocalDirectory([string]$Path) {
    if (!$Path -or $Path -notmatch '^[A-Za-z]:[\\/]') { throw 'Specify a fully qualified local installation directory.' }
    $full = [IO.Path]::GetFullPath($Path).TrimEnd('\')
    if ($full.Length -le 3) { throw 'An installation directory cannot be a drive root.' }
    return $full
}
function Assert-PlainPath([string]$Path) {
    for ($p = $Path; $p; $p = [IO.Path]::GetDirectoryName($p)) {
        try { $attr = [IO.File]::GetAttributes($p) }
        catch [IO.FileNotFoundException] { continue }
        catch [IO.DirectoryNotFoundException] { continue }
        if ($attr -band [IO.FileAttributes]::ReparsePoint) { throw "A linked path requires manual inspection: $p" }
    }
}
function Get-RegisteredInstall {
    $base = [Microsoft.Win32.RegistryKey]::OpenBaseKey([Microsoft.Win32.RegistryHive]::CurrentUser,[Microsoft.Win32.RegistryView]::Registry64)
    $key = $null
    try {
        $key = $base.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\Uninstall\{71B25A85-CA35-499D-8B21-FCA129398347}_is1')
        if (!$key) { return }
        $entry = [string]$key.GetValue('UninstallString')
        $match = [regex]::Match($entry,'^\s*(?:"(?<exe>[^"]+)"|(?<exe>[^"]+?))\s*$')
        if (!$match.Success) { throw 'The registered uninstaller is not a single executable path.' }
        $exe = $match.Groups['exe'].Value
        $install = [string]$key.GetValue('InstallLocation')
        if (!$install) { $install = [IO.Path]::GetDirectoryName($exe) }
        $install = Resolve-LocalDirectory $install
        if ([IO.Path]::GetDirectoryName($exe) -ine $install -or [IO.Path]::GetFileName($exe) -notmatch '^unins[0-9]{3}\.exe$') {
            throw 'The registered uninstaller points outside the ORYVIA installation.'
        }
        [pscustomobject]@{Root=$install;Uninstaller=$exe;Version=[string]$key.GetValue('DisplayVersion')}
    } finally { if ($key) { $key.Dispose() }; $base.Dispose() }
}
function Get-InstallKey([string]$Root) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Root.ToLowerInvariant()))).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Assert-Idle([string]$AppPath) {
    $expected = @('01741BBF4D72248B2EC578604184F2C318E4AF9BDAABD8BE6C5B518F7EDF85B2','FBF6B74C705A923660649E92FD5D16989D2E2C1789E11A73D2C17C668BAC5C09')
    $guard = $null
    foreach ($candidate in @((Join-Path $PSScriptRoot 'Verified-ActivityGuard.ps1'),(Join-Path $AppPath 'windows_wheel_runtime.ps1'))) {
        Assert-PlainPath $candidate
        if ([IO.File]::Exists($candidate) -and $expected -contains (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash) {
            $guard = $candidate
            break
        }
    }
    if (!$guard) { throw 'The supported activity checker is missing. Extract all files from the maintenance companion and retry.' }
    $shell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $savedPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        $output = & $shell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $guard -Mode CheckForUpdate -AppDirectory $AppPath 2>&1
        $guardExit = $LASTEXITCODE
    } finally { $ErrorActionPreference = $savedPreference }
    if ($guardExit -ne 0) { throw ("Close ORYVIA and finish active analyses. If the HTTP service was left running, use stop_workstation.cmd in this installation after your jobs finish, then retry. " + ($output -join ' ')) }
}
function Get-CacheItems([string]$BrowserRoot) {
    # Disk, code and GPU caches are disposable. IndexedDB, Local Storage,
    # Service Worker, session state, profile settings and downloads are retained.
    $relative = @('Default\Cache','Default\Code Cache','Default\GPUCache','Default\DawnGraphiteCache',
                  'Default\DawnWebGPUCache','GPUCache','GrShaderCache','ShaderCache','GraphiteDawnCache')
    foreach ($leaf in $relative) {
        $dir = [IO.Path]::GetFullPath([IO.Path]::Combine($BrowserRoot,$leaf))
        if (!$dir.StartsWith($BrowserRoot+'\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Unexpected cache directory.' }
        Assert-PlainPath $dir
        if (![IO.Directory]::Exists($dir)) { continue }
        $pending = [Collections.Generic.Stack[string]]::new()
        $pending.Push($dir)
        while ($pending.Count) {
            $item = $pending.Pop()
            $attr = [IO.File]::GetAttributes($item)
            if ($attr -band [IO.FileAttributes]::ReparsePoint) { throw "A cache contains a link: $item" }
            if ($attr -band [IO.FileAttributes]::Directory) {
                [pscustomobject]@{Path=$item;Directory=$true;Bytes=[long]0}
                foreach ($child in [IO.Directory]::EnumerateFileSystemEntries($item)) { $pending.Push($child) }
            } else {
                [pscustomobject]@{Path=$item;Directory=$false;Bytes=[IO.FileInfo]::new($item).Length}
            }
        }
    }
}

$registration = Get-RegisteredInstall
$besideProduct = [IO.File]::Exists([IO.Path]::Combine($PSScriptRoot,'ORYVIA.Workstation.exe'))
if ($InstallDirectory) { $install = Resolve-LocalDirectory $InstallDirectory }
elseif ($besideProduct) { $install = Resolve-LocalDirectory $PSScriptRoot }
elseif ($registration) { $install = $registration.Root }
elseif ($Action -eq 'Status') { Write-Output 'No registered ORYVIA Workstation installation for this Windows user. For a portable copy use -InstallDirectory PATH.'; return }
else { throw 'No registered ORYVIA Workstation installation for this Windows user.' }
if ($besideProduct -and (Resolve-LocalDirectory $PSScriptRoot) -ine $install) { throw 'Run this copy beside its own ORYVIA installation.' }
Assert-PlainPath $install
$app = Join-Path $install 'ORYVIA_Workstation_App'
$citation = Join-Path $app 'CITATION.cff'
$policy = Join-Path $app 'distribution_policy.json'
foreach ($file in @((Join-Path $install 'ORYVIA.Workstation.exe'),$citation,$policy)) {
    Assert-PlainPath $file
    if (![IO.File]::Exists($file)) { throw "No complete public ORYVIA installation at $install. Missing $([IO.Path]::GetFileName($file))." }
}
$meta = Get-Content -LiteralPath $policy -Raw -Encoding UTF8 | ConvertFrom-Json
$version = [regex]::Match([IO.File]::ReadAllText($citation),'(?im)^version:\s*["'']?([0-9]+(?:\.[0-9]+){3})["'']?\s*$').Groups[1].Value
if (!$version -or $meta.product -ne 'ORYVIA Workstation' -or $version -ne $meta.version) { throw 'The ORYVIA citation and release identity disagree.' }
$registered = $registration -and $install -ieq $registration.Root
if ($registered -and $version -ne $registration.Version) { throw 'The Windows registration and installed release version disagree.' }
if ($Action -eq 'Uninstall' -and !$registered) { throw 'This is a portable or unregistered copy. There is no registered uninstaller for this directory.' }
$key = Get-InstallKey $install
$profile = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) ('ORYVIA\Desktop\'+$key.Substring(0,16))
$browser = Join-Path $profile 'WebView2\EBWebView'
Write-Output ("ORYVIA Workstation {0}; current-user registered installation: {1}" -f $version,[bool]$registered)
Write-Output "Installation: $install"
Write-Output "Browser profile: $profile"

$mutex = $null
$held = $false
try {
    if ($Action -ne 'Status') {
        $mutex = [Threading.Mutex]::new($false,'Local\ORYVIA.Workstation.'+$key)
        try { $held = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $held=$true }
        if (!$held) { throw 'Close this workstation before running maintenance.' }
    }
    if ($Action -eq 'Uninstall') {
        Assert-Idle $app
        Assert-PlainPath $registration.Uninstaller
        if (![IO.File]::Exists($registration.Uninstaller)) { throw 'The registered uninstall executable is missing.' }
        $start = @{FilePath=$registration.Uninstaller;Wait=$true;PassThru=$true}
        if ($Silent) { $start.ArgumentList=@('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART'); $start.WindowStyle='Hidden' }
        $uninstaller = Start-Process @start
        if ($uninstaller.ExitCode -ne 0) { throw "The uninstaller returned $($uninstaller.ExitCode)." }
        if (Get-RegisteredInstall) { throw 'Uninstall cancelled or incomplete. Windows still has a registration for this product.' }
        Write-Output 'Uninstalled the registered application. Study files and personal settings remain in their original locations.'
        return
    }
    $items = @(Get-CacheItems $browser)
    $files = @($items | Where-Object { !$_.Directory })
    $sum = [long](($files | Measure-Object -Property Bytes -Sum).Sum)
    Write-Output ("Disposable cache: {0} files; {1} logical bytes." -f $files.Count,$sum)
    if ($Action -eq 'ClearCache') {
        # A detached analysis has no browser cache. Only the desktop mutex and
        # access to the actual cache files matter for this operation.
        foreach ($file in $files) {
            try { $probe = [IO.File]::Open($file.Path,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None); $probe.Dispose() }
            catch { throw "The browser is still using its cache. Close this workstation, wait for WebView2 to exit, then retry." }
        }
        $volume = [IO.DriveInfo]::new([IO.Path]::GetPathRoot($browser))
        $before = $volume.AvailableFreeSpace
        foreach ($file in $files) {
            Assert-PlainPath $file.Path
            [IO.File]::Delete($file.Path)
        }
        foreach ($dir in @($items | Where-Object { $_.Directory } | Sort-Object { $_.Path.Length } -Descending)) {
            Assert-PlainPath $dir.Path
            [IO.Directory]::Delete($dir.Path,$false)
        }
        Write-Output ("Removed {0} cache files. Free-space change on {1}: {2} bytes." -f $files.Count,$volume.Name,($volume.AvailableFreeSpace-$before))
    }
} finally {
    if ($held) { $mutex.ReleaseMutex() }
    if ($mutex) { $mutex.Dispose() }
}

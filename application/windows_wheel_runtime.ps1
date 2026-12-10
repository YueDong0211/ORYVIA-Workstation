#requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateSet('Prepare','Repair','CheckForUpdate')][string]$Mode = 'Repair',
    [Parameter(Mandatory=$true)][string]$AppDirectory,
    [string]$PreparedFile,
    [string]$InstallerDirectory,
    [string]$WheelDirectory,
    [switch]$Offline
)
$ErrorActionPreference = 'Stop'
$env:PSModulePath = [IO.Path]::Combine($PSHOME,'Modules')
$app = [IO.Path]::GetFullPath($AppDirectory).TrimEnd('\')
$dll = 'msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll'
$dllHash = 'A4C2229BDC2A2A630ACDC095B4D86008E5C3E3BC7773174354F3DA4F5BEB9CDE'
$targets = @((Join-Path $app ('vendor\numpy.libs\'+$dll)), (Join-Path $app ('vendor\pandas.libs\'+$dll)))
$wheels = @(
    @{Name='numpy-2.3.5-cp312-cp312-win_amd64.whl'; Hash='86945F2EE6D10CDFD67BCB4069C1662DD711F7E2A4343DB5CECEC06B87CF31AA'; Entry=('numpy.libs/'+$dll); Url='https://files.pythonhosted.org/packages/2d/57/8aeaf160312f7f489dea47ab61e430b5cb051f59a98ae68b7133ce8fa06a/numpy-2.3.5-cp312-cp312-win_amd64.whl'},
    @{Name='pandas-3.0.1-cp312-cp312-win_amd64.whl'; Hash='536232A5FE26DD989BD633E7A0C450705FDC86A207FEC7254A55E9A22950FE43'; Entry=('pandas.libs/'+$dll)}
)
function Get-FileDigest([string]$Path) {
    $stream=[IO.File]::OpenRead($Path)
    $hash=[Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($hash.ComputeHash($stream)).Replace('-','') }
    finally { $hash.Dispose(); $stream.Dispose() }
}
function Has-ExpectedFile([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $false }
    $f=Get-Item -LiteralPath $Path -Force
    return ($f.Length -eq 575056 -and (Get-FileDigest $Path) -eq $dllHash)
}
function Save-VerifiedFile([string]$From,[string]$To) {
    if (Has-ExpectedFile $To) { return }
    $directory=[IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($To))
    [void][IO.Directory]::CreateDirectory($directory)
    $tmp=Join-Path $directory ('.oryvia-runtime-'+[Guid]::NewGuid().ToString('N')+'.tmp')
    try {
        [IO.File]::Copy($From,$tmp)
        if (-not (Has-ExpectedFile $tmp)) { throw 'The verified dependency changed during local copying.' }
        if ([IO.File]::Exists($To)) { [IO.File]::Replace($tmp,$To,[Management.Automation.Language.NullString]::Value) } else { [IO.File]::Move($tmp,$To) }
    } finally { if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) } }
}
function Read-Wheel([string]$Path,$Spec,[string]$OutFile) {
    if ((Get-FileDigest $Path) -ne $Spec.Hash) {
        throw ('The wheel checksum is incorrect: '+$Spec.Name+'. Obtain the original Windows x64 CPython 3.12 wheel from PyPI.')
    }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive=[IO.Compression.ZipFile]::OpenRead($Path)
    try {
        $entry=$archive.GetEntry($Spec.Entry)
        if (!$entry -or $entry.Length -ne 575056) { throw 'The expected runtime component is missing from the wheel.' }
        $inputStream=$entry.Open()
        try {
            $outputStream=[IO.File]::Open($OutFile,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
            try { $inputStream.CopyTo($outputStream) } finally { $outputStream.Dispose() }
        } finally { $inputStream.Dispose() }
    } finally { $archive.Dispose() }
    if (-not (Has-ExpectedFile $OutFile)) { throw 'The runtime component does not match the PyPI release.' }
}
$temporary=$null
$mutex=$null
$locked=$false
try {
    if ($Mode -eq 'CheckForUpdate') {
        $install=[IO.Directory]::GetParent($app).FullName.TrimEnd('\')+'\'
        # Setup runs before the new application is copied. Use read-only Windows
        # process handles independently of the installed Python and WMI service.
        Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32.SafeHandles;

public static class OryviaUpdateProcess {
    [DllImport("kernel32.dll", SetLastError=true)]
    private static extern SafeProcessHandle OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern bool QueryFullProcessImageName(SafeProcessHandle process, uint flags, StringBuilder image, ref int length);
    [DllImport("ntdll.dll")]
    private static extern int NtQueryInformationProcess(SafeProcessHandle process, int infoClass, IntPtr buffer, int capacity, out int used);
    [StructLayout(LayoutKind.Sequential)]
    private struct UnicodeString { public ushort Length, Maximum; public IntPtr Buffer; }

    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern uint GetLongPathName(string path, StringBuilder buffer, uint capacity);
    [DllImport("shell32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    private static extern IntPtr CommandLineToArgvW(string commandLine, out int argc);
    [DllImport("kernel32.dll")]
    private static extern IntPtr LocalFree(IntPtr memory);

    private static string CanonicalPath(string path) {
        path = Path.GetFullPath(path.Replace('/', '\\'));
        // Even when an analysis names a new file, its parent may use an 8.3 alias.
        string existing = path;
        while (existing != null && !Directory.Exists(existing) && !File.Exists(existing))
            existing = Path.GetDirectoryName(existing);
        if (existing == null) return path;
        var full = new StringBuilder(32768);
        uint size = GetLongPathName(existing, full, (uint)full.Capacity);
        if (size == 0 || size >= full.Capacity) return path;
        return full.ToString().TrimEnd('\\') + path.Substring(existing.TrimEnd('\\').Length);
    }

    private static bool ScriptInInstallation(string command, string app) {
        int count;
        IntPtr args = CommandLineToArgvW(command, out count);
        if (args == IntPtr.Zero) throw new Win32Exception(Marshal.GetLastWin32Error());
        try {
            for (int i=1; i<count; i++) {
                string arg = Marshal.PtrToStringUni(Marshal.ReadIntPtr(args, i * IntPtr.Size));
                if (String.IsNullOrEmpty(arg)) continue;
                if (arg.StartsWith("--", StringComparison.Ordinal) && arg.IndexOf('=') > 0)
                    arg = arg.Substring(arg.IndexOf('=') + 1);
                if (!Path.IsPathRooted(arg)) continue;
                try {
                    if (CanonicalPath(arg).StartsWith(app, StringComparison.OrdinalIgnoreCase)) return true;
                } catch (ArgumentException) { } catch (NotSupportedException) { }
            }
        } finally { LocalFree(args); }
        return command.Replace('/', '\\').IndexOf(app, StringComparison.OrdinalIgnoreCase) >= 0;
    }

    public static bool UsesInstall(int pid, string install, string app) {
        install = CanonicalPath(install).TrimEnd('\\') + "\\";
        app = CanonicalPath(app).TrimEnd('\\') + "\\";
        using (var process = OpenProcess(0x1000, false, pid)) { // PROCESS_QUERY_LIMITED_INFORMATION
            if (process.IsInvalid) {
                int error = Marshal.GetLastWin32Error();
                if (error == 5 || error == 87) return false; // Protected foreign process or exited PID.
                throw new Win32Exception(error);
            }
            int capacity = 32768;
            var image = new StringBuilder(capacity);
            if (QueryFullProcessImageName(process, 0, image, ref capacity) &&
                CanonicalPath(image.ToString()).StartsWith(install, StringComparison.OrdinalIgnoreCase)) return true;

            // A user-installed R or Python can run a script from the product.
            int header = Marshal.SizeOf(typeof(UnicodeString));
            int bytes = header + 65536;
            IntPtr buffer = Marshal.AllocHGlobal(bytes);
            try {
                int used;
                int status = NtQueryInformationProcess(process, 60, buffer, bytes, out used);
                if (status == unchecked((int)0xc000010a) || status == unchecked((int)0xc0000022)) return false;
                if (status != 0 || used < header || used > bytes)
                    throw new InvalidOperationException("Windows could not read an analysis process for the update check.");
                var line = (UnicodeString)Marshal.PtrToStructure(buffer, typeof(UnicodeString));
                if (line.Length == 0) return false;
                long offset = line.Buffer.ToInt64() - buffer.ToInt64();
                if (offset < header || offset > used - line.Length || line.Length > line.Maximum || (line.Length & 1) != 0)
                    throw new InvalidOperationException("Windows returned an incomplete process command line.");
                string text = Marshal.PtrToStringUni(line.Buffer, line.Length / 2);
                return ScriptInInstallation(text, app);
            } finally { Marshal.FreeHGlobal(buffer); }
        }
    }
}
'@
        foreach ($process in [Diagnostics.Process]::GetProcesses()) {
            try {
                if ($process.ProcessName -notmatch '^(ORYVIA\.Workstation|pythonw?|Rscript|Rterm|R)$') { continue }
                if ($process.Id -ne $PID -and [OryviaUpdateProcess]::UsesInstall($process.Id, $install, $app+'\')) {
                    throw 'Close the running workstation and finish or stop its active analyses before updating.'
                }
            } finally { $process.Dispose() }
        }
        exit 0
    }
    if (!$app.EndsWith('\ORYVIA_Workstation_App',[StringComparison]::OrdinalIgnoreCase)) { throw 'Select the ORYVIA_Workstation_App installation directory.' }
    if ($Mode -eq 'Prepare' -and !$PreparedFile) { throw 'Setup did not supply a temporary dependency destination.' }
    $sha=[Security.Cryptography.SHA256]::Create()
    try { $key=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($app.ToLowerInvariant()))).Replace('-','') } finally { $sha.Dispose() }
    $mutex=[Threading.Mutex]::new($false,'Local\ORYVIA-wheel-'+$key)
    try { $locked=$mutex.WaitOne(120000) } catch [Threading.AbandonedMutexException] { $locked=$true }
    if (!$locked) { throw 'Another workstation setup is still preparing dependencies. Retry after it completes.' }
    $source=$null
    foreach ($candidate in @($targets + (Join-Path ([Environment]::GetFolderPath('System')) 'msvcp140.dll'))) {
        if (Has-ExpectedFile $candidate) { $source=$candidate; break }
    }
    if (!$source) {
        $temporary=Join-Path ([IO.Path]::GetTempPath()) ('oryvia-wheel-'+[Guid]::NewGuid().ToString('N'))
        [void][IO.Directory]::CreateDirectory($temporary)
        $expanded=Join-Path $temporary 'verified.dll'
        $dirs=@($WheelDirectory,$env:ORYVIA_WHEEL_CACHE)
        if ($InstallerDirectory) { $dirs+=@($InstallerDirectory,(Join-Path $InstallerDirectory 'wheel-cache')) }
        $dirs+=@(Join-Path ([IO.Directory]::GetParent($app).FullName) 'wheel-cache')
        foreach ($dir in $dirs) {
            if (!$dir) { continue }
            foreach ($spec in $wheels) {
                $path=Join-Path $dir $spec.Name
                if ([IO.File]::Exists($path)) { Read-Wheel $path $spec $expanded; $source=$expanded; break }
            }
            if ($source) { break }
        }
        if (!$source) {
            if ($Offline -or $env:ORYVIA_WHEEL_OFFLINE -eq '1') { throw 'Offline mode needs the original numpy-2.3.5-cp312-cp312-win_amd64.whl or pandas-3.0.1-cp312-cp312-win_amd64.whl. Put one in wheel-cache next to the installer or set ORYVIA_WHEEL_CACHE to its directory.' }
            [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
            $download=Join-Path $temporary $wheels[0].Name
            Add-Type -AssemblyName System.Net.Http
            $netHandler=[Net.Http.HttpClientHandler]::new()
            $netHandler.AllowAutoRedirect=$false
            $client=[Net.Http.HttpClient]::new($netHandler)
            $client.Timeout=[TimeSpan]::FromSeconds(90)
            try {
                $response=$client.GetAsync($wheels[0].Url,[Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
                try {
                    [void]$response.EnsureSuccessStatusCode()
                    if ($response.Content.Headers.ContentLength -and $response.Content.Headers.ContentLength -ne 12782922) { throw 'Unexpected upstream wheel length.' }
                    $stream=$response.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
                    $out=[IO.File]::Open($download,[IO.FileMode]::CreateNew)
                    try {
                        $buffer=New-Object byte[] 65536
                        [long]$bytes=0
                        while (($read=$stream.Read($buffer,0,$buffer.Length)) -gt 0) {
                            $bytes+=$read
                            if ($bytes -gt 12782922) { throw 'The upstream wheel exceeds its published size.' }
                            $out.Write($buffer,0,$read)
                        }
                    } finally { $out.Dispose(); $stream.Dispose() }
                } finally { $response.Dispose() }
            } finally { $client.Dispose() }
            Read-Wheel $download $wheels[0] $expanded
            $source=$expanded
        }
    }
    if ($Mode -eq 'Prepare') { Save-VerifiedFile $source $PreparedFile }
    else { foreach ($target in $targets) { Save-VerifiedFile $source $target } }
    Write-Output 'Verified the Windows numerical runtime.'
    exit 0
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    if ($Mode -ne 'CheckForUpdate') { [Console]::Error.WriteLine('Use repair_runtime.cmd with ORYVIA_WHEEL_CACHE for a local wheel, or retry with access to files.pythonhosted.org.') }
    exit 1
} finally {
    if ($temporary) {
        foreach ($name in @('verified.dll',$wheels[0].Name)) { $p=Join-Path $temporary $name; if ([IO.File]::Exists($p)) { [IO.File]::Delete($p) } }
        if ([IO.Directory]::Exists($temporary)) { [IO.Directory]::Delete($temporary,$false) }
    }
    if ($locked) { $mutex.ReleaseMutex() }
    if ($mutex) { $mutex.Dispose() }
}


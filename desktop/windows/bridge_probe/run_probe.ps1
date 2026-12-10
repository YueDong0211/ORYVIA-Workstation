[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Repository,
    [Parameter(Mandatory)][string]$WorkDirectory,
    [string]$Python,
    [int]$TimeoutSeconds = 900,
    # -Mapping runs the design as written (folder mapping + filters on /api/*); the default serves static files from disk.
    [switch]$Mapping
)
# Runs the WP-40 bridge probe end to end and adds the no-port check to its report.
# Output: <WorkDirectory>\bridge_probe_report.json. Nothing is written to the repository.
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath($Repository)
$work = [IO.Path]::GetFullPath($WorkDirectory)
$bin = Join-Path $work 'bin'
if (!$Python) { $Python = [IO.Path]::GetFullPath((Join-Path $repo '..\..\检查与预览\test_runtime\runtime\python\python.exe')) }  # a copy for checks, never the user's app
if (!(Test-Path -LiteralPath $Python -PathType Leaf)) { throw "Python runtime not found: $Python" }
New-Item -ItemType Directory -Force -Path $work | Out-Null

$binary = & (Join-Path $PSScriptRoot 'build_probe.ps1') -OutputDirectory $bin | Select-Object -Last 1
$rawReport = Join-Path $work 'probe_raw.json'
$finalReport = Join-Path $work 'bridge_probe_report.json'
if (Test-Path -LiteralPath $rawReport) { Remove-Item -LiteralPath $rawReport -Force }
$pipe = 'oryvia-wp40-' + [Guid]::NewGuid().ToString('N')
$profile = Join-Path $work 'webview2-profile'
$argLine = '--root "{0}" --python "{1}" --static "{2}" --out "{3}" --profile "{4}" --pipe-name {5}' -f `
    $repo, $Python, (Join-Path $repo 'static'), $rawReport, $profile, $pipe
if ($Mapping) { $argLine += ' --mapping' }

function Get-ProcessTree([int]$RootId) {
    $rows = @(Get-CimInstance -ClassName Win32_Process -Property ProcessId, ParentProcessId, Name)
    $ids = @{}
    $ids[$RootId] = $true
    $grew = $true
    while ($grew) {
        $grew = $false
        foreach ($row in $rows) {
            if ($ids.ContainsKey([int]$row.ParentProcessId) -and -not $ids.ContainsKey([int]$row.ProcessId)) {
                $ids[[int]$row.ProcessId] = $true
                $grew = $true
            }
        }
    }
    $names = @{}
    foreach ($row in $rows) {
        if ($ids.ContainsKey([int]$row.ProcessId)) { $names[$row.Name] = 1 + [int]$names[$row.Name] }
    }
    return [pscustomobject]@{ Ids = $ids; Names = $names; Count = $ids.Count }
}

Write-Output ('Starting probe: ' + $binary)
$proc = Start-Process -FilePath $binary -ArgumentList $argLine -PassThru -WindowStyle Normal

# A listening endpoint is State 'Listen', or an endpoint with no remote end (0.0.0.0:0). The second form
# is how Get-NetTCPConnection reports loopback listeners on this machine (State is empty).
function Test-Listening($connection) {
    return ($connection.State -eq 'Listen') -or ($connection.RemotePort -eq 0 -and $connection.RemoteAddress -eq '0.0.0.0')
}

$samples = 0; $maxTree = 0; $maxNames = @{}; $portHits = @{}; $systemListenersMax = 0; $treeStates = @{}
$acl = $null; $aclError = $null
$deadline = (Get-Date).AddSeconds($TimeoutSeconds)
$timedOut = $false
while (-not $proc.HasExited) {
    if ((Get-Date) -gt $deadline) { $timedOut = $true; Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue; break }
    $tree = Get-ProcessTree -RootId $proc.Id
    $samples++
    if ($tree.Count -gt $maxTree) { $maxTree = $tree.Count }
    foreach ($name in $tree.Names.Keys) {
        if ($tree.Names[$name] -gt [int]$maxNames[$name]) { $maxNames[$name] = $tree.Names[$name] }
    }
    $connections = @(Get-NetTCPConnection -ErrorAction SilentlyContinue)
    $listeners = @($connections | Where-Object { Test-Listening $_ })
    if ($listeners.Count -gt $systemListenersMax) { $systemListenersMax = $listeners.Count }
    foreach ($c in $connections) {
        if ($tree.Ids.ContainsKey([int]$c.OwningProcess)) { $treeStates['[' + $c.State + ']'] = $true }
    }
    foreach ($c in $listeners) {
        if ($tree.Ids.ContainsKey([int]$c.OwningProcess)) {
            $portHits[[string]$c.OwningProcess + ' ' + $c.LocalAddress + ':' + $c.LocalPort] = $true
        }
    }
    if ($null -eq $acl) {
        # Read the pipe's DACL while the bridge is up; the pipe exists only during the run.
        try { $acl = (Get-Acl -LiteralPath ('\\.\pipe\' + $pipe)).Sddl } catch { $aclError = $_.Exception.Message }
    }
    Start-Sleep -Milliseconds 500
}
if (-not $proc.HasExited) { $proc.WaitForExit(5000) | Out-Null }

# Positive control: a listening socket in a child of this script must be found by the same tree query.
# (A TcpListener inside PowerShell itself reports no LISTEN state, so it cannot serve as the control.)
$controlScript = Join-Path $work 'control_listener.py'
@('import socket, time', 's = socket.socket()', "s.bind(('127.0.0.1', 0))", 's.listen()',
  'print(s.getsockname()[1], flush=True)', 'time.sleep(60)') | Set-Content -LiteralPath $controlScript -Encoding ASCII
$controlProc = Start-Process -FilePath $Python -ArgumentList ('-I -X utf8 "' + $controlScript + '"') -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2
$controlTree = Get-ProcessTree -RootId $PID
$control = @(Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { (Test-Listening $_) -and $controlTree.Ids.ContainsKey([int]$_.OwningProcess) }).Count
if (-not $controlProc.HasExited) { Stop-Process -Id $controlProc.Id -Force -ErrorAction SilentlyContinue }

$hits = @($portHits.Keys)
$check = [ordered]@{
    method = 'Get-NetTCPConnection sampled every 500 ms while BridgeProbe.exe ran. A listener is State Listen or an endpoint with no remote end (0.0.0.0:0). Each listener owner is compared with the process tree rooted at BridgeProbe.exe (desktop_bridge.py and the WebView2 processes are its descendants).'
    samples = $samples
    tree_connection_states_seen = @($treeStates.Keys)
    process_tree_max_processes = $maxTree
    process_tree_max_by_name = $maxNames
    listeners_owned_by_tree = $hits
    listeners_owned_by_tree_count = $hits.Count
    system_listeners_max_seen_outside_tree = $systemListenersMax
    positive_control_listeners_in_wrapper_tree = $control
    pipe_dacl_sddl = $acl
    pipe_dacl_error = $aclError
    pass = ($samples -gt 0 -and $hits.Count -eq 0 -and $control -ge 1)
}

if (-not (Test-Path -LiteralPath $rawReport)) {
    $raw = [ordered]@{ schema = 'ORYVIA_WP40_BRIDGE_PROBE_V1'; status = 'no_report'; timed_out = $timedOut }
} else {
    $raw = Get-Content -LiteralPath $rawReport -Raw -Encoding UTF8 | ConvertFrom-Json
    $raw | Add-Member -NotePropertyName 'timed_out' -NotePropertyValue $timedOut
}
$raw | Add-Member -NotePropertyName 'probe_exit_code' -NotePropertyValue $proc.ExitCode -Force
$raw | Add-Member -NotePropertyName 'no_port_check' -NotePropertyValue $check -Force
$raw | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $finalReport -Encoding UTF8
Write-Output ('Report: ' + $finalReport)
Write-Output ('Probe exit code: ' + $proc.ExitCode + '; timed out: ' + $timedOut)
Write-Output ('No-port check pass: ' + $check.pass + ' (samples ' + $samples + ', listeners owned by probe tree ' + $hits.Count + ', control ' + $control + ')')

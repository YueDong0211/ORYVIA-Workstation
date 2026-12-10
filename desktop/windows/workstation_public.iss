#define AppTitle "ORYVIA Workstation"
#ifndef BackendFolder
  #define BackendFolder "ORYVIA_Workstation_App"
#endif

; All editions contain the same desktop, scientific runtimes and WebView2 SDK.
; The offline edition also supplies Microsoft's Evergreen standalone installer.

[Setup]
AppId={{71B25A85-CA35-499D-8B21-FCA129398347}
AppName={#AppTitle}
AppVersion={#PackageVersion}
AppPublisher=ORYVIA
DefaultDirName={localappdata}\Programs\ORYVIA\PublicWorkstation
UsePreviousAppDir=yes
DisableProgramGroupPage=yes
DefaultGroupName=ORYVIA Workstation
PrivilegesRequired=lowest
ArchitecturesAllowed=x64os
ArchitecturesInstallIn64BitMode=x64os
MinVersion=10.0.19041
SetupIconFile=oryvia.ico
Uninstallable=not IsPortable
CreateUninstallRegKey=not IsPortable
UninstallDisplayIcon={app}\ORYVIA.Workstation.exe
CloseApplications=no
OutputDir={#OutputPath}
#ifdef LiteSetup
  #ifdef WebView2Installer
    #error Lite Setup uses the system WebView2 Runtime. Choose one edition.
  #endif
OutputBaseFilename=ORYVIA-Workstation-{#PackageVersion}-Windows-x64-Setup
Compression=lzma2/normal
LZMADictionarySize=16384
LZMANumBlockThreads=1
#else
  #ifdef WebView2Installer
OutputBaseFilename=ORYVIA_Workstation_Windows_x64_Offline_Setup_{#PackageVersion}
#else
OutputBaseFilename=ORYVIA_Workstation_Windows_x64_Setup_{#PackageVersion}
  #endif
Compression=lzma2/fast
#endif
SolidCompression=yes
LanguageDetectionMethod=none
WizardStyle=modern
LicenseFile={#PayloadPath}\ORYVIA_Workstation_App\LICENSE.txt

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "zh"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[CustomMessages]
en.NeedFramework=ORYVIA Workstation requires .NET Framework 4.8 or later (included in Windows 10 version 2004 and later).
zh.NeedFramework=ORYVIA 工作站需要 .NET Framework 4.8 或更新版本（Windows 10 2004 及以后版本已自带）。
en.ExistingWorkstation=This folder already contains files. Choose a new or empty folder for ORYVIA.
zh.ExistingWorkstation=该文件夹已有文件。请选择新文件夹或空文件夹安装 ORYVIA。
en.OpenWorkstation=Open ORYVIA Workstation
zh.OpenWorkstation=打开 ORYVIA 工作站
#ifdef LiteSetup
en.LiteNeedsWebView=Lite Setup requires Microsoft Edge WebView2 Runtime. Install the Microsoft Edge WebView2 Runtime, then restart Setup.
zh.LiteNeedsWebView=精简版需要 Microsoft Edge WebView2 运行时。请先安装 Microsoft Edge WebView2 Runtime，然后重新运行安装程序。
#endif
#ifdef WebView2Installer
en.SetupWebView=Installing the Microsoft Edge WebView2 Runtime for the desktop window...
zh.SetupWebView=正在安装桌面窗口所需的 Microsoft Edge WebView2 运行时…
en.WebViewFailure=Microsoft Edge WebView2 setup did not register a usable runtime (code %1). Check the Windows account's installation permissions, then retry Setup.
zh.WebViewFailure=Microsoft Edge WebView2 未能注册可用的运行时（错误码 %1）。请检查 Windows 账户的安装权限后重试。
en.WebViewCorrupt=The bundled Microsoft Edge WebView2 installer failed its integrity check. Obtain a fresh copy of the ORYVIA installer.
zh.WebViewCorrupt=随包提供的 Microsoft Edge WebView2 安装程序校验失败。请重新取得 ORYVIA 安装包。
#endif

[Files]
Source: "{#PayloadPath}\ORYVIA_Workstation_App\windows_wheel_runtime.ps1"; Flags: dontcopy
Source: "{tmp}\oryvia-numerical-runtime.dll"; DestDir: "{app}\ORYVIA_Workstation_App\vendor\numpy.libs"; DestName: "msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll"; Flags: external ignoreversion
Source: "{tmp}\oryvia-numerical-runtime.dll"; DestDir: "{app}\ORYVIA_Workstation_App\vendor\pandas.libs"; DestName: "msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll"; Flags: external ignoreversion
#ifdef WebView2Installer
; Place the signed, already-compressed redistributable first for on-demand extraction.
Source: "{#WebView2Installer}"; DestDir: "{tmp}"; DestName: "MicrosoftEdgeWebView2RuntimeInstallerX64.exe"; Flags: dontcopy nocompression
#endif
Source: "{#PayloadPath}\ORYVIA.Workstation.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#PayloadPath}\ORYVIA_Desktop\*"; DestDir: "{app}\ORYVIA_Desktop"; Flags: ignoreversion recursesubdirs
Source: "{#PayloadPath}\Manage-ORYVIA-Workstation.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#PayloadPath}\*.cmd"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#PayloadPath}\README*.md"; DestDir: "{app}"; Flags: ignoreversion skipifsourcedoesntexist
Source: "{#PayloadPath}\{#BackendFolder}\*"; DestDir: "{app}\{#BackendFolder}"; \
    Excludes: "\vendor\numpy.libs\msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll,\vendor\pandas.libs\msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll,\workspace_data\*,\runs\*,\explorations\*,\publication_figures\*,\diy_formulas\*,\logs\*,\connection.json,\launcher_state.json,\runtime_environment.json,\network_settings.json,*.log,__pycache__\*,*.pyc,\r_library\workstation_runtime.json"; \
    Flags: ignoreversion recursesubdirs

[Icons]
Name: "{userprograms}\ORYVIA Public Workstation\ORYVIA Workstation"; Filename: "{app}\ORYVIA.Workstation.exe"; WorkingDir: "{app}"; Check: not IsPortable
Name: "{userprograms}\ORYVIA Public Workstation\Clear ORYVIA cache"; Filename: "{app}\Clear-ORYVIA-Cache.cmd"; WorkingDir: "{app}"; Check: not IsPortable
Name: "{userprograms}\ORYVIA Public Workstation\Uninstall ORYVIA Workstation"; Filename: "{app}\Uninstall-ORYVIA-Workstation.cmd"; WorkingDir: "{app}"; Check: not IsPortable
Name: "{userdesktop}\ORYVIA Workstation"; Filename: "{app}\ORYVIA.Workstation.exe"; WorkingDir: "{app}"; Check: not IsPortable

[Run]
Filename: "{app}\ORYVIA.Workstation.exe"; WorkingDir: "{app}"; Description: "{cm:OpenWorkstation}"; Flags: postinstall nowait skipifsilent; Check: not IsPortable

[UninstallRun]
Filename: "{app}\stop_workstation.cmd"; WorkingDir: "{app}"; Flags: runhidden skipifdoesntexist; RunOnceId: "StopService"

[InstallDelete]
Type: files; Name: "{app}\ORYVIA_Workstation_App\oryvia_r_native.dll"; Check: RetiredRLibrary

[Code]
function AcquisitionScript: String;
begin
  Result := ExpandConstant('{tmp}\windows_wheel_runtime.ps1');
end;

function MatchesDigest(const Path, Expected: String): Boolean;
begin
  Result := FileExists(Path) and (CompareText(GetSHA256OfFile(Path), Expected) = 0);
end;

function RetiredRLibrary: Boolean;
begin
  Result := MatchesDigest(ExpandConstant('{app}\ORYVIA_Workstation_App\oryvia_r_native.dll'), 'e7eb6485953b76ffab7ec975784bb37383e088e6e8c5e0e8ee72ce19864585f4');
end;

function CanUpdateTarget(const Target: String): Boolean;
var
  App, Citation, Policy: String;
begin
  App := AddBackslash(Target) + 'ORYVIA_Workstation_App\';
  Citation := App + 'CITATION.cff';
  Policy := App + 'distribution_policy.json';
  Result := FileExists(AddBackslash(Target) + 'ORYVIA.Workstation.exe') and
       ((MatchesDigest(Citation,'36cbca04286fd097844682ef1357b74d810ab38a0ff24cc7d9af592f3d33a6cb') and MatchesDigest(Policy,'5ae32aa7abadcb325bf9ede05fd4754970985b31ade12d535d936bb3a48be527')) or
        (MatchesDigest(Citation,'27e8762dc67bca3586aed87fccae230f1232cb0cb5f55292d4fda77989a78f14') and MatchesDigest(Policy,'0dd509ff1004a931a86ddf06ace1ff5687dd88493cf4f2876ad766dbc67041f9')) or
        (MatchesDigest(Citation,'d31ffd33f7000b550328acad90cd0b28c07b1ac5d8852833a3cbf3f1d9849867') and MatchesDigest(Policy,'f68950955809e0e4770fd8004d179da74689492856e5209a3924f95a2e644a17')));
end;

function AcquireNumericalRuntime(const Target: String; CheckUpdate: Boolean): String;
var
  Shell, Params, Common, App, Cache: String;
  ExitCode: Integer;
begin
  Result := '';
  Shell := ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe');
  App := AddBackslash(Target) + 'ORYVIA_Workstation_App';
  Common := '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + AcquisitionScript + '" -AppDirectory "' + App + '"';
  ExtractTemporaryFile('windows_wheel_runtime.ps1');
  if CheckUpdate then begin
    if not Exec(Shell, Common + ' -Mode CheckForUpdate', '', SW_HIDE, ewWaitUntilTerminated, ExitCode) or (ExitCode <> 0) then begin
      Result := 'Finish active analyses and close the workstation before updating. Your inputs and saved runs remain in place.';
      Exit;
    end;
  end;
  Cache := ExpandConstant('{param:WHEELCACHE|}');
  Params := Common + ' -Mode Prepare -PreparedFile "' + ExpandConstant('{tmp}\oryvia-numerical-runtime.dll') + '" -InstallerDirectory "' + ExpandConstant('{src}') + '"';
  if Cache <> '' then Params := Params + ' -WheelDirectory "' + Cache + '"';
  if ExpandConstant('{param:OFFLINE|0}') = '1' then Params := Params + ' -Offline';
  Log('Preparing Windows numerical library.');
  if not ExecAndLogOutput(Shell, Params, '', SW_HIDE, ewWaitUntilTerminated, ExitCode, nil) or (ExitCode <> 0) then
    Result := 'The verified numerical runtime is unavailable. Connect to files.pythonhosted.org or put the original NumPy 2.3.5 or pandas 3.0.1 CPython 3.12 win_amd64 wheel in wheel-cache next to Setup. For another folder use /WHEELCACHE="C:\path\to\wheels". Setup has not changed your installation.';
end;

function IsPortable: Boolean;
begin
  Result := ExpandConstant('{param:PORTABLE|0}') = '1';
end;

#if defined(WebView2Installer) || defined(LiteSetup)
function RuntimeVersionExists(const RootKey: Integer): Boolean;
var
  Value: String;
  Version: Int64;
begin
  Result := False;
  if RegQueryStringValue(RootKey, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Value) then
    if StrToVersion(Trim(Value), Version) then
      Result := Version > 0;
end;

function HasWebView2: Boolean;
begin
  Result := RuntimeVersionExists(HKLM32) or RuntimeVersionExists(HKCU32) or RuntimeVersionExists(HKCU64);
end;

#endif

#ifdef WebView2Installer
function EnsureDesktopRuntime: String;
var
  FileName: String;
  ExitCode, Attempt: Integer;
begin
  Result := '';
  if IsPortable or HasWebView2 then
    Exit;
  WizardForm.PreparingLabel.Caption := CustomMessage('SetupWebView');
  WizardForm.Update;
  FileName := ExpandConstant('{tmp}\MicrosoftEdgeWebView2RuntimeInstallerX64.exe');
  ExtractTemporaryFile('MicrosoftEdgeWebView2RuntimeInstallerX64.exe');
  if CompareText(GetSHA256OfFile(FileName), '{#WebView2SHA256}') <> 0 then begin
    Result := CustomMessage('WebViewCorrupt');
    Exit;
  end;
  if not Exec(FileName, '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, ExitCode) then begin
    Result := FmtMessage(CustomMessage('WebViewFailure'), [IntToStr(ExitCode)]);
    Exit;
  end;
  Log(Format('WebView2 standalone setup returned %d', [ExitCode]));
  for Attempt := 1 to 20 do begin
    if HasWebView2 then Exit;
    Sleep(250);
  end;
  Result := FmtMessage(CustomMessage('WebViewFailure'), [IntToStr(ExitCode)]);
end;
#endif

function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Target: String;
  Update: Boolean;
  Entry: TFindRec;
begin
  Result := '';
  Target := ExpandConstant('{app}');
  Update := False;
  if FindFirst(AddBackslash(Target) + '*', Entry) then
    try
      repeat
        if (Entry.Name <> '.') and (Entry.Name <> '..') then begin
          Update := CanUpdateTarget(Target);
          if not Update then Result := CustomMessage('ExistingWorkstation');
          break;
        end;
      until not FindNext(Entry);
    finally
      FindClose(Entry);
    end;
  if (Result = '') and not IsDotNetInstalled(net48, 0) then
    Result := CustomMessage('NeedFramework');
#ifdef WebView2Installer
  if Result = '' then
    Result := EnsureDesktopRuntime;
#endif
#ifdef LiteSetup
  if (Result = '') and not IsPortable and not HasWebView2 then
    Result := CustomMessage('LiteNeedsWebView');
#endif
  if Result = '' then Result := AcquireNumericalRuntime(Target, Update);
end;

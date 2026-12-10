# Maintain a Windows installation

Extract the maintenance companion to an ordinary user folder. Double-click `Manage-ORYVIA-Workstation.cmd` to see which installation the tool found and how many disposable browser-cache bytes belong to it. Choose the second option to clear that cache, or double-click `Uninstall-ORYVIA-Workstation.cmd` to open the registered uninstaller. Windows shows its usual confirmation dialog. Close the workstation and finish active analyses first.

From PowerShell in the extracted folder:

```powershell
.\Manage-ORYVIA-Workstation.ps1 -Action Status
.\Manage-ORYVIA-Workstation.ps1 -Action ClearCache
.\Manage-ORYVIA-Workstation.ps1 -Action Uninstall
```

The default target is the current user's registered installation, including a custom installation path. When run beside the desktop executable, the tool uses that directory. For a portable copy, pass `-InstallDirectory 'D:\Applications\ORYVIA'` to inspect its identity and clear its default browser cache. Only registered installations have the Windows uninstaller. Automated administrators can add `-Silent` to an explicit uninstall command. For machines that restrict running internet-downloaded scripts, use the same local script policy that your organization uses for other reviewed PowerShell utilities.

Cache clearing targets the application's per-installation WebView2 disk, code and graphics cache folders. Study directories, local storage, personal settings, externally supplied input files and shared runtimes remain available. The tool rejects junctions and symbolic links in the selected caches. It uses the installation identity used by the desktop and the same maintenance activity check as Setup. Keep `Verified-ActivityGuard.ps1` with the companion when servicing an older installation. Profiles created using a manual `--profile-root` option follow the user's chosen location.

The default report gives file counts and logical cache bytes. Clearing also measures the change in free space on the affected volume. Other processes may be using the same volume at that time. A normal uninstall removes the program and Windows registration. Users can inspect retained studies in `ORYVIA_Workstation_App\workspace_data`, and personal settings in the browser profile printed by the status command.

The HTTP transport can continue running an analysis after its window closes. Cache cleaning only needs the desktop and its WebView2 cache files to be closed. Before uninstalling a workstation that uses the HTTP transport, finish any running analyses and stop the retained service with `stop_workstation.cmd` from that installation.


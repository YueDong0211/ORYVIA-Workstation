# Build and test on Windows x64

Run the following PowerShell commands from this source directory on Windows 10 version 2004 or later, or Windows 11. Use a new build destination and an ordinary user account. Builds leave the source checkout untouched. Compilation requires the x64 .NET Framework 4.8 compiler. Running the desktop requires the Microsoft Edge WebView2 Evergreen Runtime.

## Build the readable Python edition

Use a build interpreter running Python 3.11 or later. The program itself uses the hash-pinned CPython 3.12.10 embeddable distribution and 18 Windows wheels. The first build downloads these files plus the official WebView2 SDK. Each download is checked against its pinned SHA-256 digest. The two wheel copies of the Microsoft numerical library are left out of the product. The desktop launcher acquires the required file on the end user's computer.

```powershell
py -3.12 tools/build.py --mode source --output C:\build\oryvia-source --cache C:\build\oryvia-cache
& 'C:\build\oryvia-source\ORYVIA.Workstation.exe'
```

For offline building supply a populated cache and a local copy of `microsoft.web.webview2.1.0.4314.35.nupkg` using `--offline --sdk <file>`. Instead of downloading the Python runtime and wheels again, supply a trusted existing installation with `--runtime-from <installation>`. The copy step omits both locally acquired DLL copies. Source mode writes Python command-line entry guards in the build output so the published compilation inputs retain their original bytes. [Python and wheel hashes](packaging/windows-runtime.lock.json) · [WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4314.35)

## Compile the native edition and installer

The scientific build uses Cython 3.1.3, the Rtools45 MinGW-w64 GCC 14.3.0 compiler, and the CPython 3.12.10 Windows headers. The `python.3.12.10.nupkg` NuGet SHA-256 is `0eb85c2dfccccf1b17352de4c397f69194035b7d37149eacc16f1147d93de3b8`. Extract its `tools/include` directory. The `--sdk` option takes the WebView2 package whose SHA-256 is `90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4`. Install Inno Setup 7.1.1 and pass `--iscc` to build the installer after the desktop program. [Python build files](https://www.nuget.org/packages/python/3.12.10) · [Rtools45](https://cran.r-project.org/bin/windows/Rtools/rtools45/rtools.html) · [Inno Setup](https://jrsoftware.org/isinfo.php)

```powershell
py -3.12 -m venv C:\build\oryvia-tools
$python = 'C:\build\oryvia-tools\Scripts\python.exe'
& $python -m pip install 'Cython==3.1.3'
& $python tools/build.py --mode native --jobs 8 --output C:\build\oryvia-native --cache C:\build\oryvia-cache --headers C:\build\python-sdk\tools\include --gcc C:\rtools45\x86_64-w64-mingw32.static.posix\bin\gcc.exe --sdk C:\build\oryvia-cache\microsoft.web.webview2.1.0.4314.35.nupkg --iscc 'C:\Program Files (x86)\Inno Setup 7\ISCC.exe'
```

The installer is written to the sibling `oryvia-native-installer` directory. Each released extension and its exact Python input are identified in `packaging/scientific-inputs.sha256.json`. Release 2026.12.10.8 reuses 264 unchanged native extensions from .7. The observed-coordinate likelihood extension was recompiled with Cython 3.1.3 and CPython 3.12.10. Its export now carries the declared measurement unit and the number of observed coordinates. The installer includes the updated process check, maintenance commands and seven readable R analyses. Build timestamps and compiler paths can affect executable file hashes. Compare synthetic results and the published release checksums independently. [Build input mapping](packaging/scientific-inputs.sha256.json)

## Run regression tests

Use the trusted embedded Python and the matching numerical dependencies from an installed workstation. A fresh source or native build may need to run `repair_runtime.cmd` first. The examples below assume the generated product is in `C:\build\oryvia-native`. Use a separate temporary directory for installed-application tests. The verifier installs into a new directory, starts the actual service and checks a synthetic association run, the P/q/SE boundary, the QQ export and the method catalogue.

```powershell
$app = 'C:\build\oryvia-native\ORYVIA_Workstation_App'
& 'C:\build\oryvia-native\repair_runtime.cmd'
& "$app\runtime\python\python.exe" -I -B tools/test_source.py --vendor "$app\vendor"
py tools/verify_windows_install.py --installer C:\build\oryvia-native-installer\ORYVIA-Workstation-2026.12.10.8-Windows-x64-Setup.exe --expected-version 2026.12.10.8 --sha256 <installer-sha256> --extract C:\build\oryvia-test-install --receipt C:\build\scientific-check.json
```

The standalone projection replay uses the same fixed design as the supplementary table. Run it in a Python environment with the pinned NumPy and SciPy versions, or with the installed embedded interpreter.

```powershell
& "$app\runtime\python\python.exe" -I -B tests/benchmarks/benchmark_projection_interval_coverage.py
```

## R and optional programs

The seven application scripts implement the R analyses. The installer supplies their source, the shared R helpers, and the version specifications in `application/runtime_r.lock.json` and `application/runtime_bayesian.lock.json`. Select and install the R packages for the analysis following their own upstream licences. The R interpreter, R packages, PLINK 2 and other optional executables are external. Keep local studies, result files, package libraries and personal configuration outside the source checkout. [Installed and external components](third-party-components.json)

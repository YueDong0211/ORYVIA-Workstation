# ORYVIA Workstation

ORYVIA Workstation runs genetic association, phenotype and posterior-effect analyses on the user's computer. The Windows application opens a local study, runs a method, and exports its estimates, diagnostic plots and underlying tables. The Windows release starts in English and retains the language selected in a saved profile.

## Install on Windows

Use 64-bit Windows 10 version 2004 (build 19041) or later, .NET Framework 4.8 or later, and Microsoft Edge WebView2 Evergreen.

Download `ORYVIA-Workstation-2026.12.10.7-Windows-x64-Setup.exe` and `SHA256SUMS.txt` from the 2026.12.10.7 release. Compare the installer hash with `Get-FileHash -Algorithm SHA256 <installer>`, then open Setup as your ordinary Windows user. The desktop uses Microsoft Edge WebView2 Evergreen. Microsoft supplies the runtime independently on systems where it is missing. [Windows releases](https://github.com/YueDong0211/ORYVIA-Workstation/releases) · [Microsoft WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)

Open **ORYVIA Public Workstation → ORYVIA Workstation** in the Start menu. The default executable is `%LOCALAPPDATA%\Programs\ORYVIA\PublicWorkstation\ORYVIA.Workstation.exe`.

Choose **Examples** in the GWAS studio to try the synthetic genotype matrix and two phenotypes. Select the GLM workflow, run the analysis and export the association table. An observed P value, its multiple-testing adjustment and a missing standard error have distinct meanings in the exported data. The linked input guide defines dosage, coordinates, units, missing values and allele-frequency fields. [Input formats](application/docs/INPUTS.md) · [Study workflow](application/docs/study_workflow.md)

Setup checks for an existing, content-matched Windows numerical runtime. If needed it obtains the pinned NumPy Windows wheel from PyPI, verifies the entire download, and checks the library inside it. For offline installation provide the original NumPy 2.3.5 or pandas 3.0.1 CPython 3.12 win_amd64 wheel in a `wheel-cache` folder next to Setup. An explicit `/WHEELCACHE="C:\path\to\wheels" /OFFLINE=1` also works. The normal launcher repairs a missing local runtime. The installed `repair_runtime.cmd` supports `ORYVIA_WHEEL_CACHE` and `ORYVIA_WHEEL_OFFLINE=1`. Reopen a working session after the update has completed.

## Source and scientific interpretation

The released installer passed independent online and offline installation tests on hosted Windows Server 2022. The Windows desktop passed 18 checks across ten local cold launches and 33 routes. Both a complete native rebuild and a readable Python build reproduced the 1,200-row synthetic GLM table and QQ export. [Operating guide](docs/OPERATING_REPORT.md) · [Tool index](docs/TOOL_INDEX.md) · [Release evidence in the manuscript](publication/MANUSCRIPT.md)

The `application` directory contains the Python sources for the 265 compiled analysis and service modules, their launchers and resources, and seven R analysis implementations plus their two support scripts. The Windows desktop host, bridge and installer source are under `desktop/windows`. Method-specific integrations use external R, packages or programs when required. For mashr set `HAP_RSCRIPT` to an installed Rscript executable and, when needed, `ORYVIA_WORKSTATION_R_LIBRARY` to an existing absolute library directory. The workstation reports the availability of the tools used by the selected method. [Build and test](BUILDING.md) · [Installed and external components](THIRD_PARTY_NOTICES.md) · [Method extensions](application/docs/method_extensions.md)

The paper and supplementary counts accompany the synthetic fixed-design interval experiment. The replay compares ten documented seeds under two settings. The 80 counts include coverage and totals for active and null target coefficients. [Manuscript](publication/MANUSCRIPT.md) · [Supplementary counts](publication/SUPPLEMENTARY_COUNTS.tsv) · [Replay](tests/benchmarks/benchmark_projection_interval_coverage.py)

[Operating guide](docs/OPERATING_REPORT.md) · [Analysis methods and dependencies](docs/TOOL_INDEX.md)

## Citation and terms

Cite Yue Dong, *ORYVIA Workstation*, version 2026.12.10.7, and the original methods used in the analysis. The version DOI identifies this release. The concept DOI resolves to the workstation series. Original software uses the terms in LICENSE. Earlier MIT-licensed material and third-party components keep their own terms. [Citation metadata](CITATION.cff) · [Version DOI](https://doi.org/10.5281/zenodo.25053915) · [Concept DOI](https://doi.org/10.5281/zenodo.23429902) · [Licence](LICENSE)

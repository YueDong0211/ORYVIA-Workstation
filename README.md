# ORYVIA Workstation

A local Windows application for genetic association and marker-effect analysis. Match genotypes to phenotypes, fit a model, inspect its uncertainty and export both the figure and the values behind it. The desktop starts in English and remembers the language selected in a saved profile.

**[Download Windows Setup](https://github.com/YueDong0211/ORYVIA-Workstation/releases/download/v2026.12.10.8/ORYVIA-Workstation-2026.12.10.8-Windows-x64-Setup.exe)** · [User guide](docs/USER_GUIDE.md) · [Input formats](application/docs/INPUTS.md) · [Tool index](docs/TOOL_INDEX.md) · [Research report](publication/MANUSCRIPT.md)

<picture>
  <source media="(max-width: 640px)" srcset="docs/figures/relatedness-and-detection-narrow.png">
  <img src="docs/figures/relatedness-and-detection.png" width="100%" alt="Across 32 paired simulations, unadjusted GLM, GLM with one principal component and MLM reported a null hit in 32, 1 and 1 scans, and detected the injected marker in 16, 27 and 22 scans respectively.">
</picture>

*Association in a structured population.* Each simulated dataset contained two population groups. Adding one genotype principal component reduced scans with any Bonferroni-positive null marker from 32/32 to 1/32 and detected the injected marker in 27/32 scans. The report describes how the groups and kinship matrix were constructed. [Methods and results](publication/MANUSCRIPT.md) · [Underlying counts](publication/SUPPLEMENTARY_COUNTS.tsv)

## Install and run a first study

1. **Check the system.** Use 64-bit Windows 10 version 2004 (build 19041) or later, .NET Framework 4.8 or later and [Microsoft Edge WebView2 Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/).
2. **Install.** Download Setup and the [release checksum](https://github.com/YueDong0211/ORYVIA-Workstation/releases/download/v2026.12.10.8/SHA256SUMS.txt). In the download directory, run the command below and compare the complete digest. Open Setup under your ordinary Windows account.
3. **Run the packaged example.** Open **ORYVIA Workstation** from the Start menu. In the GWAS studio, choose **Examples**, load the genotype table and two phenotypes, select **GLM** and run the analysis.
4. **Inspect the export.** The example produces **1,200 marker–trait rows**. Open the association table and export the QQ plot. For your own data, check the matched material IDs, effect allele and phenotype units before fitting. [Study workflow](application/docs/study_workflow.md)

```powershell
Get-FileHash -Algorithm SHA256 .\ORYVIA-Workstation-2026.12.10.8-Windows-x64-Setup.exe
```

**Offline installation.** Download the [pinned NumPy wheel](https://files.pythonhosted.org/packages/2d/57/8aeaf160312f7f489dea47ab61e430b5cb051f59a98ae68b7133ce8fa06a/numpy-2.3.5-cp312-cp312-win_amd64.whl) on a connected machine and put it in a `wheel-cache` folder next to Setup on the target machine. Preinstall WebView2 if it is missing. Run the following in the directory containing Setup. The installer verifies the wheel and the numerical library it contains. Use `/WHEELCACHE="<path>"` for a different directory. The installed `repair_runtime.cmd` accepts `ORYVIA_WHEEL_CACHE` and `ORYVIA_WHEEL_OFFLINE=1`. [Pinned dependency hashes](packaging/windows-runtime.lock.json)

```powershell
.\ORYVIA-Workstation-2026.12.10.8-Windows-x64-Setup.exe /OFFLINE=1
```

## Choose an analysis

| What you have | What you can examine | Where to start |
| --- | --- | --- |
| A genotype matrix and matched phenotypes | Associations conditional on covariates, ancestry or relatedness; marker-level estimates and diagnostics | [Study workflow](application/docs/study_workflow.md) |
| Signed effects and sampling standard errors | Single- or multi-trait shrinkage, posterior uncertainty and direction of effect | [Methods and dependencies](docs/TOOL_INDEX.md) |
| An existing GWAS table | Reported probabilities, adjustments over the supplied testing family, and QQ plots | [Input definitions](application/docs/INPUTS.md) |
| Trait measurements by genotype or group | Changes in dispersion and their sensitivity to the measurement scale | [Variance association (vQTL / vGWAS)](docs/TOOL_INDEX.md) |
| Regional signed statistics and an allele-aligned LD matrix | How reference LD changes fine-mapping estimates for a locus | [Conditional analysis and fine-mapping](docs/TOOL_INDEX.md) |
| A method that needs external R or another program | Which inputs, executable and packages that analysis requires | [Method extensions](application/docs/method_extensions.md) |

Use **Start → ORYVIA Public Workstation → Clear ORYVIA cache** to remove cached browser files. **Uninstall ORYVIA Workstation** removes the application and preserves saved studies. Both commands check for an active session.

## Installation and scientific checks

For release 2026.12.10.7, two fresh Windows Server 2022 machines tested the same installer, one online and one with a local wheel cache. Both restarted the installed service, rendered the method catalogue in Edge and exported the two-trait GLM. The catalogue contained 101 entries, including 84 callable methods. Separate acceptance runs tested ten local cold launches and 33 routes. An external R installation with `mashr` reproduced 48 marker–trait rows across two workstation versions. [Operating report](docs/OPERATING_REPORT.md) · [Release measurements](publication/MANUSCRIPT.md)

The [research manuscript](publication/MANUSCRIPT.md) also reports where the scientific methods lost accuracy, including fixed-effect interval undercoverage and rice-height transfer to a new site. The [supplementary counts](publication/SUPPLEMENTARY_COUNTS.tsv) and [fixed-design replay](tests/benchmarks/benchmark_projection_interval_coverage.py) make the interval experiment inspectable.

## Source, citation and support

The [application source](application/) contains the scientific modules, service and R integrations. The [Windows host and installer](desktop/windows/) handle the desktop window and setup. See [building from source](BUILDING.md) for the development environment and verification commands.

Cite the release you used and the statistical methods used in your study, for example **Yue Dong (2026). ORYVIA Workstation, version 2026.12.10.8. https://github.com/YueDong0211/ORYVIA-Workstation/releases/tag/v2026.12.10.8**, together with the all-versions DOI below.

| Release | DOI |
| --- | --- |
| All versions (resolves to the latest archived release) | [10.5281/zenodo.23429902](https://doi.org/10.5281/zenodo.23429902) |
| 2026.12.10.7 (latest archived release) | [10.5281/zenodo.25053915](https://doi.org/10.5281/zenodo.25053915) |

[Citation file](CITATION.cff) · [Issues and installation help](https://github.com/YueDong0211/ORYVIA-Workstation/issues)

Source is available under the [author’s licence](LICENSE). Redistribution and comparative benchmarking of the covered code or binaries require written permission. Earlier MIT components retain their grant, and third-party components retain their licences. [Third-party notices](THIRD_PARTY_NOTICES.md) · [Version history](https://doi.org/10.5281/zenodo.23429902)

[Project website](https://yuedong0211.github.io/ORYVIA-Workstation/) · [GenoEffects for the Linux command line](https://github.com/YueDong0211/GenoEffects)

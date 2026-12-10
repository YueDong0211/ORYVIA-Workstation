# ORYVIA Workstation 2026.12.10.8

Run ORYVIA.Workstation.exe on 64-bit Windows 10 or Windows 11 with Microsoft Edge WebView2 Runtime installed. The workstation opens in English on first use. Choose another language in the interface to save that preference. Analysis inputs and results stay on this computer under the installed application directory.

Open the GWAS import workspace for summary statistics or select the genotype and phenotype workflow for individual-level data. The software supplies a synthetic two-trait example. Confirm the units, allele coding and ploidy in the input preview. Keep the import log and downloaded run metadata with any reported result.

Read **ORYVIA_Workstation_App/docs/INPUTS.md** for accepted input formats and biological meaning. Each method page describes the required inputs, model settings and output interpretation. Runtime and method citations accompany the application in **CITATION.cff** and the method pages. **LICENSE.txt**, **THIRD_PARTY_NOTICES.md** and **ASSET_LICENSES.md** record the applicable terms.

## Optional R analyses

The native Python and plotting workflows are included. R-based methods additionally require an external 64-bit R installation and the packages reported by the selected method. Configure **HAP_RSCRIPT** with the full path to Rscript.exe and **ORYVIA_WORKSTATION_R_LIBRARY** with the full path to the compatible package library before starting the workstation. R packages and their licences are provided by their respective upstream projects. Missing R components are identified by the method, with no substitution of a different statistical procedure.

## Windows numerical runtime

Setup verifies an existing compatible Microsoft runtime file or obtains it on this computer from the original NumPy wheel published on PyPI. For offline installation, put the original numpy-2.3.5-cp312-cp312-win_amd64.whl or pandas-3.0.1-cp312-cp312-win_amd64.whl in a wheel-cache folder beside the installer. Specify /OFFLINE=1 to disable network retrieval and /WHEELCACHE= followed by the full local directory to choose another folder. After installation, repair_runtime.cmd can restore missing files. Set ORYVIA_WHEEL_CACHE for a local wheel directory and ORYVIA_WHEEL_OFFLINE=1 for offline repair.

The seven R analyses now ship as readable application scripts. Install external R and the packages for the selected method under their own licences. See the accompanying public source repository for the application code and build instructions.

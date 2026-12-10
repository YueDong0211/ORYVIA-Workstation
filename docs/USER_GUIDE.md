# ORYVIA Workstation user guide

## Start with a question and a table

Use the Windows desktop to analyse a local study interactively. The choice of analysis depends on what was measured and on the unit to which the result will apply. A difference between haplotype carriers, a difference in residual variance and a prediction for a new individual are three separate questions.

| Question | Prepare | Analysis and interpretation |
| --- | --- | --- |
| Is a marker associated with a quantitative phenotype? | Genotypes, a phenotype table with matching material IDs, and the covariates specified by the study design | Fit an association model. The slope is a difference per unit of the declared genotype coding, conditional on the fitted covariates. |
| Which signed effects are supported across traits? | Effect estimates and positive sampling standard errors, matched alleles and named traits | Fit the appropriate shrinkage method. Keep the unshrunk estimate, posterior estimate and sign uncertainty together. |
| Does variability differ among genotypes? | Individual observations, group definitions, measurement units and batch or environmental variables | Examine the mean and dispersion separately. A difference after log transformation concerns relative variation on a different scale. |
| Can a marker score predict at a new site? | Historical training records, site and year identifiers, and variables available at prediction time | Hold out the deployment group. Fit centring, population adjustments and model tuning inside each training split. Compare against a historical mean and a model with the same available predictors. |

For sequence files, orthogroups, ordered phenotypes and regional summary statistics, consult the input guide. An existing orthogroup label can annotate a haplotype analysis. Pairwise orthology inference requires evidence such as a rooted gene tree and a species mapping. [Input formats](../application/docs/INPUTS.md) · [Methods and dependencies](TOOL_INDEX.md)

## Install and run the reference study

1. Download the Windows x64 Setup executable and the checksum list from the same release. In PowerShell, run `Get-FileHash -Algorithm SHA256 -LiteralPath 'C:\Downloads\your-installer.exe'` with your actual path. Compare the entire hash with the line for that executable.
2. Run Setup under the account that will use the workstation. The desktop uses Microsoft Edge WebView2 Evergreen. For an offline installation, put the specified original Windows wheel in a `wheel-cache` folder next to Setup before starting it with `/OFFLINE=1`. The installation guide lists the exact accepted versions and their hashes. [Download and installation](https://github.com/YueDong0211/ORYVIA-Workstation/releases/latest) · [Pinned dependencies](../packaging/windows-runtime.lock.json)
3. Open **ORYVIA Workstation** from the Start menu. In the GWAS studio, open **Examples**, load the genotype table and the two example phenotypes, choose **GLM**, and run the study. For these packaged inputs the association table contains **1,200 marker–trait rows**. This row count checks the example import and export. The number of independent materials is a separate quantity.
4. Open the saved result and download its association table and run summary. The association export is `association.tsv`. The run's `summary.json` identifies the engine and trait diagnostics. Keep the exported analysis settings with both files. The hosted installation test independently starts the service and checks these outputs. [Installation test](../tools/verify_windows_install.py)

## Import your own study

Keep the original file and record its assembly, allele convention and units. Review the matched sample count before fitting. Check the identities on both sides if counts are smaller than expected. Multiple rows for one plant or person can represent repeated measurements; record the sampling unit before choosing a model.

An integer in a genotype column needs a biological definition. A 0/1 carrier indicator estimates a carrier–noncarrier difference. A dosage estimates an effect per additional copy of the counted allele. Values from 0 to 4 might be tetraploid counts or five unordered labels. Choose a route that accepts the declared ploidy or categorical coding. Preserve missing calls; a measured zero is an observation. For ordered scores, specify the category order explicitly.

When importing published association statistics, keep the original P values, effect allele, effect scale and sampling SE. A missing SE still permits inspection of the supplied P value. Posterior fitting requires compatible effects and SEs. A file containing only selected hits cannot provide a full-scan QQ diagnostic. The summary import computes BH adjustment over the supplied valid tests. To reproduce a study-wide adjustment, import the original testing family. [Supported fields](../application/docs/INPUTS.md) · [Worked statistical examples](OPERATING_REPORT.md)

## Read a result before making a claim

For a quantitative outcome, report the slope and its unit, uncertainty, sample count and adjustment set. A posterior interval describes mass under the fitted model; a pointwise confidence interval for a fixed slope answers a different question. Copy the interval type and target into the figure legend. In the eight additional fixed-design simulations, the respective coverage counts were 292/1,152 and 1,091/1,152. The denominator counts marker–trait targets within simulated datasets. [Statistical methods](../application/docs/study_workflow.md) · [Report and counts](../publication/MANUSCRIPT.md)

For a QQ figure, keep the table of plotted values and identify the tested population. A departure can reflect relatedness, sample structure or polygenicity. For a variance association, report the measurement scale, group sizes, outliers, mean adjustment and pattern of missingness. If applying a correction, retain the original measurements and compare conclusions on both scales.

## Resolve a failed or incomplete run

| What you see | Check | Next action |
| --- | --- | --- |
| The desktop opens but the local service is unavailable | The installation identity, WebView2 and acquisition of the pinned numerical runtime | Open the installed runtime repair command. In an offline environment, point it to the verified wheel cache. [Build and runtime instructions](../BUILDING.md) |
| The fit reports fewer samples or an unestimable slope | Matched IDs, observed phenotype values, genotype variation and linear dependence among covariates | Correct the mapping or choose an estimable contrast. Save the original inputs and start a fresh run. |
| A method requires an additional engine | The specific executable or R package listed for that method | Install the named dependency and repeat its availability check. [Optional methods](../application/docs/method_extensions.md) |
| Cache cleanup or uninstall reports active work | The open desktop, running analyses and the installation named by the message | Save results, close the desktop, let active jobs finish and run maintenance again. [Maintenance guide](../desktop/windows/maintenance/README.md) |

Use the installed **Clear ORYVIA cache** entry for disposable workstation files and the **Uninstall ORYVIA Workstation** entry to remove the registered application in editions that provide these shortcuts. A shared computer can contain multiple Windows accounts; perform this operation under the account that installed the program. Preserve the study directory and its exports separately.

## Reproduce and cite a run

Record the **product version**, input identifiers, assembly, coding, trait unit, model, covariates, optional engine versions and the run's completion state. When reporting an issue, include the failed step and a minimal synthetic example that reproduces it. Remove identifying research data before posting. [Citation](../CITATION.cff) · [Research manuscript](../publication/MANUSCRIPT.md) · [Supplementary results](../publication/SUPPLEMENTARY_COUNTS.tsv) · [Report a problem](https://github.com/YueDong0211/ORYVIA-Workstation/issues/new/choose)

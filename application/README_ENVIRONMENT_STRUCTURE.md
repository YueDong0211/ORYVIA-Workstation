# Environmental response structure

This module describes one measured phenotype across explicitly declared environments. It separates average material differences, environmental means and the remaining interaction. It can help identify materials with similar means but different response profiles, or environments that distinguish otherwise similar materials. It does not require an OG mapping or genotype file.

## Inputs and workflow

Open **Environmental response structure**, choose **Current aligned data** or an uploaded phenotype table, and read its columns. Current aligned data reuses the materials matched by ID in the data workspace; it does not require another upload. Select at least three condition columns. Supply the phenotype name, measurement unit and numeric scale; confirm that the selected columns measure the same phenotype on comparable scales. Each row must represent one unique material with a clearly defined value in each condition. Uploaded tables can contain unselected text columns; columns are selected by their original names.

Aligned data are resolved on the server. The selected column order, sample IDs and values are frozen before the job enters the queue. The result records the dataset ID, original source hashes and SHA256 hashes of the sample IDs, column selection, selected matrix and replay input. Switching the current dataset clears the column selection and requires confirmation again. Saved results remain tied to their original inputs.

The conditions need not be field environments. For a disease score measured against several pathogen strains, declare the same disease-score phenotype and its actual unit/scale, with each strain as a condition. This analyses cross-strain response; it does not turn those observations into drought or other unmeasured environmental responses.

The calculation uses rows complete across the selected columns. It does not impute observations or overwrite uploaded files. Excluded sample IDs and the missing environments are exported. If replicates require adjustment for blocks or other experimental effects, supply the appropriate adjusted material–environment values and retain the underlying analysis as their provenance. This module does not estimate a replicate-error model from cell summaries.

The matrix has a limit of 1,000,000 cells and 128 environment columns. These are workstation resource limits, not statistical thresholds. At least three complete materials and three environments are required. The example is a deterministic synthetic height dataset containing 24 materials and five environments, in cm.

## Additive effects and interaction

For the retained $`N\times E`$ matrix $`Y`$, define


```math
\mu=\bar Y_{\cdot\cdot},\quad
a_i=\bar Y_{i\cdot}-\mu,\quad
e_j=\bar Y_{\cdot j}-\mu,
```



```math
I_{ij}=Y_{ij}-\bar Y_{i\cdot}-\bar Y_{\cdot j}+\mu.
```


The double-centered matrix has zero marginal sums. Its singular value decomposition gives the additive-main-effects-and-multiplicative-interaction structure used by AMMI [1,2]:


```math
I=U\mathrm{diag}(\sigma)V^\mathsf{T},\qquad
\widehat Y^{(K)}_{ij}=\mu+a_i+e_j+
\sum_{k=1}^{K}\sigma_kU_{ik}V_{jk}.
```


The spectrum reports $`\sigma_k^2`$ and its fraction of the total interaction sum of squares. The requested display dimension is capped at numerical rank. A default of two dimensions is a display setting, not a selected biological model. All singular components and all material metrics are retained. The biplot uses symmetric coordinates $`U\sqrt{\sigma}`$ and $`V\sqrt{\sigma}`$; their product reconstructs the interaction. Signs are oriented deterministically, but axis numbers, signs or rotations within a degenerate singular subspace do not define biological pathways.

The descriptive sum-of-squares identity is exported:


```math
\sum_{ij}(Y_{ij}-\mu)^2
=E\sum_i a_i^2+N\sum_j e_j^2+\sum_{ij}I_{ij}^2.
```


## Material response metrics

The result also includes a separate **GGE** decomposition. It subtracts only the environmental mean, $Y_{ij}-\bar Y_{\cdot j}$, retaining material main effects and their interaction. The biplot selector switches between AMMI and GGE coordinates; their centring and singular spectra remain distinct. GGE coordinates do not replace the double-centred matrix used for ecovalence or Finlay–Wilkinson metrics. Full GGE coordinates and its spectrum accompany the download. See [Yan et al. (2000), Crop Science](https://doi.org/10.2135/cropsci2000.403597x).

Wricke's ecovalence is the interaction energy contributed by a material [3]:


```math
W_i=\sum_j I_{ij}^2.
```


It has squared measurement units. A low value describes weak interaction with the selected environments. It does not establish a favorable mean, genetic association or broad adaptation to unobserved environments.

Finlay–Wilkinson regression compares each material with the mean environmental index [4]:


```math
b_i=\frac{\sum_j e_j(Y_{ij}-\bar Y_{i\cdot})}{\sum_j e_j^2},\quad
d_{ij}=Y_{ij}-\bar Y_{i\cdot}-b_ie_j,
\quad\mathrm{RMSE}_i=\sqrt{\frac1E\sum_jd_{ij}^2}.
```


A slope near one follows the average environmental response. A smaller or larger slope indicates a weaker or stronger response on the declared scale. The phenotype mean and direction must be considered separately when interpreting desirability. The original Finlay–Wilkinson example used log-transformed yields; this implementation uses the explicitly supplied scale and never applies an automatic logarithm. A constant environmental index produces an undefined slope, recorded as missing.

An optional **conditional slope standard error** is


```math
\mathrm{SE}_{\mathrm{conditional}}(b_i)=
\sqrt{\frac{\sum_jd_{ij}^2}{(E-2)\sum_je_j^2}}.
```


This quantity treats the estimated environmental index as fixed and assumes independent equal-variance residuals across environments. It excludes uncertainty in the shared index, replicate error and environmental dependence. It is therefore not presented as a fully calibrated sampling uncertainty, and no P value or confidence interval is generated. The option is off by default. The deviation RMSE is always available when the index varies.

## Outputs and interpretation

- `original_matrix.tsv` and `environment_metadata.tsv`: the exact columns passed to this analysis, before complete-row filtering. Uploaded originals remain stored separately.
- `excluded_samples.tsv`: excluded sample IDs and missing environments.
- `complete_matrix.tsv`, `interaction_matrix.tsv`: the retained observations and double-centered interaction.
- `display_reconstruction.tsv`, `display_residual.tsv`: the chosen-rank display reconstruction and residual; neither is substituted for the source observations.
- `sample_metrics.tsv`, `environment_metrics.tsv`: means, response slopes, ecovalence, deviation and the environmental index.
- `response_phenotypes.tsv`: a standard sample-by-phenotype table for reimport, with `sample_id`, `response_mean`, `response_slope`, `response_ecovalence` and `response_deviation_rmse`. It contains all retained materials, in their recorded order. Undefined slopes and deviations remain empty cells.
- `response_phenotypes_metadata.json`: metric definitions, units, selected conditions, retained and excluded material IDs, matrix hash and server-resolved source record.
- `singular_spectrum.tsv`, `sample_scores.tsv`, `environment_loadings.tsv`: complete decomposition and symmetric biplot coordinates.
- `environment_structure.json`: settings, matrix hash, inference scope and references.

The response table uses the existing material metrics without rescaling or refitting. Mean and deviation RMSE have the declared phenotype unit; slope is dimensionless; ecovalence has squared units. The environmental index is estimated from the retained materials. Changing the selected conditions or complete-material set therefore changes the population to which these descriptors refer.

Download the response table and its definitions together. To analyse a response descriptor genetically, reimport the TSV as a phenotype table with the relevant genotype data, then choose the trait direction, covariates and association model. This export does not launch GWAS, choose a favourable direction or create a new significance threshold. Original observations remain available separately.

For an analysis started from **Current aligned data**, **Continue association with response traits** now creates a new aligned dataset directly. It joins retained material IDs back to the exact original genotype, covariates and both kinship axes, preserving the original dataset. The saved observation hash and source matrix must still match. Select the trait direction and association model in that new dataset before fitting; no direction or significance threshold is chosen automatically.

The interface displays the first 200 materials and up to ten coordinate axes; full matrices and coordinate tables are exported. It provides the singular spectrum, an interactive axis-selectable biplot, individual response curves and material metrics. These outputs support descriptive environmental-response questions. A genetic association analysis requires linking a defined response to genotype in the separate association workflow; this module does not attach genetic claims to material-level differences.

## Aligned-data API

`POST /api/environment-structure` accepts one of `dataset_id`, `upload_id` or a direct `matrix` with `sample_ids`. For an aligned dataset, submit its ID, `environment_metadata` and `config`. Each metadata row names an existing `trait_id` and declares its `environment_id`, `phenotype`, `unit` and `scale`. Set `config.comparable_confirmed` only after confirming the column meanings. Aligned and uploaded sources do not accept client-supplied sample IDs or source provenance.

The job bundle contains `input.json` with the resolved matrix, sample IDs, metadata and configuration. This input can be replayed without the original in-memory dataset. `source.json` retains the original dataset identity and hashes. Results provide individual download links for the response table and its definitions, in addition to the complete ZIP.

## References

1. Gauch HG, Zobel RW. Predictive and postdictive success of statistical analyses of yield trials. *Theor Appl Genet* **76**, 1–10 (1988). https://doi.org/10.1007/BF00288824. Verified through the original article abstract in PubMed: https://pubmed.ncbi.nlm.nih.gov/24231975/.
2. Gauch HG. Model Selection and Validation for Yield Trials with Interaction. *Biometrics* **44**, 705–715 (1988). https://doi.org/10.2307/2531585. This module implements the descriptive decomposition, not the article's replicated validation procedures.
3. Wricke G. Über eine Methode zur Erfassung der ökologischen Streubreite in Feldversuchen. *Z Pflanzenzücht* **47**, 92–96 (1962). Bibliographic entry and ecovalence implementation corroborated by the official toolStability manual: https://cran.r-project.org/web/packages/toolStability/toolStability.pdf. Original full text was not retrieved in this implementation audit.
4. Finlay KW, Wilkinson GN. The analysis of adaptation in a plant-breeding programme. *Aust J Agric Res* **14**, 742–754 (1963). https://doi.org/10.1071/AR9630742. Publisher abstract verified at https://www.publish.csiro.au/cp/AR9630742.

## Validation

`environment_structure_tests.py` checks the decomposition against direct matrix identities and independent least-squares regression; checks zero interaction, constant index, missing rows, column subsets and input validation. `environment_structure_ui_qa.cjs` runs the real worker on synthetic and uploaded tables, verifies all seven locales, output downloads and mobile overflow. The receipts record actual checks and run IDs.

`environment_alignment_tests.py` checks queue-time snapshots, server-owned provenance, selected-column order, stored-file hashes, exact replay, missing-value exports and reimport through the workstation's matrix reader. `tests/environment_aligned_ui.cjs` checks explicit condition selection, seven-language controls, changed datasets, delayed responses, saved-result ownership and result-specific download links. A historical disease-score replay uses pathogen strains as conditions and independently checks all four response descriptors against double centring and least-squares regression.

# From phenotype definition to reproducible evidence

ORYVIA connects original data, a declared statistical question, fitted effects, validation and annotated results. The primary association, posterior-effect and causal routes retain their own estimands. Supplementary calculations are saved separately and carry the identities of the inputs they actually use.

Capability review: **23 October 2026**. Implemented calculations, their model scope and study-specific validation are distinguished below.

```mermaid
flowchart LR
 A[Import and align original samples] --> B[Declare phenotype scale and study design]
 B --> C[Association or locus test]
 C --> D[Posterior effects or category contrasts]
 D --> E[Validation and sensitivity]
 E --> F[LD regions and functional evidence]
 F --> G[Figures, tables and replay bundle]
```

## Choose the analysis that matches the observation

| Question | Executable route | Main result |
|---|---|---|
| How does a quantitative phenotype vary with genotype or carrier status? | Existing GLM, fixed-null-covariance MLM/GLS and optional native FarmCPU | Adjusted association, standard error and the declared testing family |
| How does an ordered phenotype change across the selected markers? | [Ordered phenotype analysis](ordinal_association.md) | Unpenalized cumulative logit/probit association, category probabilities and model diagnostics |
| Do mutually exclusive Hap categories at one locus jointly explain a quantitative phenotype? | [Locus-wide Hap test](hap_omnibus.md) | Omnibus partial F and estimable category contrasts; optional supplied K |
| How well does a continuous-score prediction transfer to held-out materials or declared groups? | [Baseline/ridge validation](phenotype_validation.md) or [complete association-to-prediction validation](../pipeline_validation.py) | One outer prediction per material; the complete route refits preprocessing, PCA, K, association, empirical prior, selection and joint ridge inside each training split |
| Does a quantitative marker association change across environments? | [G×E mixed model](../gxe_mixed.py) | Common, interaction and joint tests, environment-specific slopes and null variance components from a declared long-table design |
| How do binary, ordered or count observations vary among related materials? | [Native generalized kinship model](../generalized_kinship.py) | Observation-model posterior coefficients, variance components and sampling diagnostics; optional material and block intercepts |
| Is a gene, region or declared marker set associated with one or several traits? | [Variant sets](../variant_set.py) and [multiple-trait sets](../multitrait_set.py) | Burden/SKAT or multivariate kernel tests with explicit memberships, testing families and numerical status |
| What effect magnitude remains after shrinkage? | Existing empirical-Bayes, native mash, joint ridge or native SuSiE route | Model-specific posterior estimates and uncertainty |
| What contrast is identified by the specified exposure design? | Existing g-formula, native BCF or paired-summary CAUSE route | The causal/standardized estimand and its separate identification and computation checks |

Independent-sample cumulative logit/probit and the native kinship models are separate routes. The latter supports binary/ordinal probit and Poisson-lognormal counts: binary/ordinal coefficients use a latent scale, and the count route currently rejects nonzero exposure offsets. Gaussian G×E uses a continuous-phenotype long table and design-defined covariance kernels; arbitrary spatial or temporal residual dependence and a freely parameterized between-environment genetic covariance are not fitted. The [analysis index](../../docs/TOOL_INDEX.md) lists the available inputs and dependencies.

The complete pipeline validator reruns Gaussian GLM/MLM, single-trait empirical-Bayes selection and joint ridge inside every inner and outer training split. It does not rerun mash, SuSiE, BCF or MR. Prediction accuracy, coefficient-interval calibration and causal identification remain separate validation targets.

## Continue from the original analysis

1. Open a completed analysis and choose **Additional methods**. Select a method from the same catalogue used by **Tools → Research methods**.
2. Choose **Use this analysis’s original matrices**, or select the current aligned dataset. The saved-source menu belongs to that specific run; opening unrelated current data does not replace it.
3. Select an original phenotype and marker IDs. Covariates are selected explicitly. Prediction validation starts with no inherited covariate PCs; its `n_pcs` setting learns PCs separately in every training fold.
4. For ordinal analysis, declare the category order and independent-observation design. For a locus test, upload the one-category-per-material table and choose a reference. For group validation, upload the indivisible group labels.
5. Run the calculation, inspect the diagnostic state and download its result bundle. Inputs, resolved settings, source hashes, formulas, references and full tables remain together. The upstream scan and primary ranking are not overwritten.

A summary-only analysis cannot supply absent individual observations. Select the original matrices or import the required data. CLI requests contain actual matrix values rather than application-local dataset/run selectors.

## Category and group tables

The upload flow uses the common CSV/TSV/XLS/XLSX reader. Choose the worksheet and header row, inspect the detected columns, and explicitly map sample ID and category/group columns. Changing the worksheet or header requires a fresh scan before column confirmation. XLSX formulas and spreadsheet error cells are rejected; XLS uses cached values and records that reader limitation.

Every source sample must occur exactly once. Original text IDs such as `001`, `01` and `1` remain distinct. Files may use a different row order: the resolver joins by exact ID. Duplicate, missing and unknown IDs are rejected before fitting. Replacing a label file clears the old labels and reference, including when reading the new file fails.

Hap categories describe one declared locus. Pattern deduplication, phased Hap reconstruction, gene-level variant aggregation and a multi-category locus test are separate operations. The application does not infer a single locus by combining correlated carrier columns.

## Parameter origins

| Setting | Origin and selection rule |
|---|---|
| Ordinal link and category order | Declared phenotype model; logit and probit have different effect scales |
| Confidence level | Requested pointwise coverage; not optimized against significance |
| Locus covariance | Identity without K; null-model REML or an explicitly fixed fraction with K, frozen across the nested models |
| Validation blocks and fold counts | Declared target of prediction and available independent groups |
| Ridge λ | Positive candidate grid, selected by pooled inner-fold prediction error within each outer training sample |
| Marker cap and candidate count | Baseline/ridge validation may use a training-X variance screen. Complete pipeline validation scans every eligible supplied marker, learns its EB ranking in the training split and selects candidate count by inner-fold prediction error |
| PCA count | Explicit adjustment choice; means, scales and loadings learned within each training fold |

Defaults and estimated quantities are written into each result. Study choices such as phenotype meaning, favourable direction, biological thresholds, label definitions and the target population are retained as declarations.

## What the release validation establishes

The ordinal fitter was compared with native R `MASS::polr` on the same synthetic dataset for both links. Coefficients, thresholds, standard errors and fitted probabilities agreed numerically. Independent numerical tests also cover gradients, separation, rank deficiency, iteration exhaustion and the sample-clustered common-slope diagnostic.

The Hap test was checked against direct OLS/GLS calculations, including F=t² for two categories, reference recoding, estimable subspaces, missing samples and original-K validation. The prediction module was checked against direct ridge equations and deliberate changes to held-out outcomes/genotypes; these changes did not alter that fold’s training transformations or tuning.

The complete pipeline tests additionally reconstruct training PCA, K and mixture posteriors, verify exact-pattern deduplication for empirical-prior learning, and preserve whole groups in both validation loops. Changing an outer test fold's genotype or outcome leaves that fold's training records unchanged. These synthetic and numerical checks verify the implemented training procedure; a study's independent replication requires its own declared cohort and comparison.

Choose the interval to match the estimand before examining the fitted effects. Central empirical Bayes intervals describe uncertainty under the fitted prior. They covered 292 of 1,152 fixed marker–trait projections in eight additional simulated datasets (25.35%). In the same experiment, pointwise Student intervals on the unshrunk estimable slopes covered 1,091 of 1,152 targets (94.70%). A prespecified family of contrasts requires a simultaneous interval if coverage is claimed for the whole family. The [research report](../../publication/MANUSCRIPT.md) explains the model assumptions, coverage target and independent replication unit. The [per-seed counts](../../publication/SUPPLEMENTARY_COUNTS.tsv) retain the denominators.

## Reproduce on a computer or cluster

The three examples contain labelled synthetic data:

```bash
python -I -X utf8 isolated_entry.py research_cli.py --request examples/ordinal_association.json --output results/ordinal_demo
python -I -X utf8 isolated_entry.py research_cli.py --request examples/hap_omnibus.json --output results/locus_demo
python -I -X utf8 isolated_entry.py research_cli.py --request examples/phenotype_validation.json --output results/validation_demo
```

Use the configured application interpreter and a new output directory. The same request envelope is supported by the existing [batch command-line entry](../research_cli.py). Each job retains its own completion state; a partial fit remains partial. These three portable modules add no native R package dependency.

# Validate prediction on held-out materials or groups

The **Phenotype prediction validation** method compares a covariate/PC baseline with ridge prediction of one continuous outcome. Every analysed sample receives one outer held-out prediction. Marker imputation, scaling, optional variance screening, PCA and ridge selection are fitted within the corresponding training fold. The recorded prediction error therefore evaluates the declared training procedure, including its inner tuning.

This module evaluates a fixed baseline-versus-ridge prediction workflow. It does not refit the association scan, empirical-Bayes prior, SuSiE, BCF or candidate-selection pipeline. Its marker summaries are fold-specific prediction coefficients and training-screen frequencies; they are not posterior inclusion probabilities, association P values or causal evidence.

## Select the intended holdout task

| Choice | Required input | What the held-out error evaluates |
| --- | --- | --- |
| `material` | Unique original sample IDs | Random held-out materials under the supplied cohort composition. Relatives can be present on both sides. |
| `group` | One explicit nonempty group label per sample | Entire user-defined groups absent from training. Both outer and inner folds keep each group intact. |

Supply labels that match the scientific question: a declared family or kinship block, population, environment or collection batch. The method does not infer these labels or establish that arbitrary groups are independent. Environment holdout additionally requires that the input rows and sample identifiers correctly represent the observational design; repeated measurements of one biological material are not converted into independent subjects by renaming their rows. Use a joint repeated-measure model for that design.

Each outer training sample must contain enough distinct groups for the inner folds. The method stops when this condition fails. It does not fall back to random material splitting. Group assignment balances sample counts while retaining whole groups; inner and outer losses weight each held-out observation equally.

## Inputs and settings

`payload` contains `sample_ids`, `genotype` (sample × marker), `marker_ids` and one numeric `outcome` per sample. Optional fields are `covariates`, `covariate_names`, `groups` and a `provenance` object. All arrays share the original sample order. Marker and sample IDs must be unique. Missing numeric entries use JSON `null`; string numbers, infinite values and booleans are rejected.

Rows with missing outcome or supplied covariates are excluded before assigning folds, with an exclusion record. Marker missingness is retained: each training fold learns its own mean for each marker, and uses that mean for its training and held-out missing entries. A marker that is entirely missing or constant in a training fold is excluded in that fold. No outcome-based marker filtering is performed.

Training means are computed from differences relative to an observed entry. Exactly constant decimal dosage columns therefore retain zero SD and cannot create a spurious principal component. SD is calculated from scaled residuals before restoring the original unit; feature screening orders these SDs, which has the same mathematical ordering as variance while avoiding underflow of its square. Missing training genotypes contribute zero centered residual after mean imputation, and the population-SD denominator remains the complete training sample size. The numerical change preserves the ridge objective and training-only preprocessing. See [Chan, Golub and LeVeque (1983)](https://doi.org/10.1080/00031305.1983.10483115) for the error analysis of sample-variance algorithms.

Supplied covariates must be observed variables available at prediction time or transformations learned independently of this cohort. A full-cohort genotype PCA, outcome-derived latent factor or previously selected score does not become leakage-free by entering the covariate matrix. Use `n_pcs` to request PCs learned from the training marker panel. The module accepts no kinship matrix or precomputed PCA shortcut.

| Setting | Default | Definition |
| --- | --- | --- |
| `split_mode` | `material` | `material` or explicit `group` holdout. |
| `outer_folds` | 5 | Independent evaluation folds, from 2 to 10. |
| `inner_folds` | 3 | Folds used only to choose ridge strength within each outer training sample, from 2 to 10. |
| `seed` | 20261022 | Reproducible partition seed. It is not optimized against prediction results. |
| `lambda_grid` | `[0.001,0.01,0.1,1,10,100]` | Predeclared positive ridge candidates. Select minimum pooled inner MSE; exact ties choose the larger value. The default is a numerical search grid, not a claim that its range contains every study's optimum. |
| `max_features` | `null` | Retain all training-variable marker columns. An explicit integer limits the panel by descending **training-only raw marker variance**, with original column order breaking ties. Every retained/excluded column is recorded. This screen is a computational choice, not a biological relevance filter. |
| `n_pcs` | 0 | Explicit number of training-derived marker PCs included as unpenalized adjustment variables. Loadings and PC scales are re-estimated in every fold. |

The method supports at most 3,000 samples, 8,192 markers, 1,000,000 source genotype cells and 20 supplied covariates. A decomposition-work check also accounts for all nested training sizes, selected marker count and PCA. Reduce the panel or explicitly choose a screening limit when the requested work exceeds the documented budget. These limits bound computation, not statistical evidence.

## Fitting and evaluation

For each training set (T), standardize the imputed marker matrix (Z_T) using its own population mean and SD. Let (D_T) contain an intercept, the training-standardized declared covariates and the optional training-fitted PCs. Both models use exactly the same (D_T). The baseline is ordinary least squares; ridge minimizes

\[
\frac{1}{n_T}\|y_T-D_T\gamma-Z_Tb\|_2^2+\lambda\|b\|_2^2.
\]

The adjustment coefficients are unpenalized. The implementation projects out the adjustment design, uses an SVD of the residual marker matrix and applies the ridge factor (s/(s^2+n_T\lambda)). It therefore avoids constructing a marker × marker inverse when there are more markers than materials. Rank-deficient or unestimable adjustment designs stop the run with the relevant error; a different adjustment set is not silently fitted.

Inner folds refit all preprocessing, then evaluate the declared lambda grid on their held-out observations. The selected lambda is used for one fresh fit on the entire outer training sample. Only then is the outer test sample transformed and predicted. Selecting a boundary value is recorded so the declared grid can be reviewed without using the outer outcomes to retune it.

The result reports pooled outer RMSE, MAE, (R^2) and Pearson correlation for each model. Pooled metrics are calculated from all held-out predictions, rather than an unweighted average of fold metrics. (R^2) uses the observed outcome mean only as an evaluation reference; it does not enter training. Undefined correlation or (R^2) is JSON `null`, for example for constant outcomes. The relative RMSE reduction is (1-\mathrm{RMSE}_{ridge}/\mathrm{RMSE}_{baseline}), when the denominator is positive. No prediction or coefficient interval is manufactured from cross-validation residuals.

Metric centering is performed relative to an observed value, so exactly constant decimal outcomes retain undefined (R^2) and correlation. Scaled residual norms preserve representable RMSE values even when their squares underflow; Pearson correlation is computed from separately scaled centered vectors. Each ridge fit centers and rescales its training response, then restores predictions and coefficients to the original units. Because the intercept is unpenalized, this is an affine re-expression of the same ridge objective and does not alter lambda.

For inner model selection, all candidates and folds within an outer-training set share the scale `a=max(abs(y_T-y_T[0]))` (one for an exactly constant response). Errors are accumulated as `sum((residual/a)^2)`, so the minimized objective is the original pooled loss divided by the same positive `a^2`. No outer-test value enters this scale. The tuning table retains `scaled_sse`, `scaled_mse` and `loss_scale`; original-unit SSE/MSE outside the representable squared range are `null`, with `squared_error_status` equal to `below_float_range` or `above_float_range`. An exact zero error remains zero. A nonrepresentable residual dynamic range stops the calculation rather than manufacturing a tie. Tests retain the same selected lambdas and rescaled predictions after common response factors of 10⁻²⁰⁰ and 10²⁰⁰; this does not assert correctness for every possible floating-point input or replace biological calibration.

Training-specific ridge coefficients are restored to the original marker unit. Their average and sign fractions across selected folds describe the stability of this predictive fit. Correlated marker coefficients may redistribute across folds without changing prediction. Feature screening frequency depends only on the training marker panel and the declared screen. Neither quantity identifies a causal gene.

## Saved outputs and replay

The full JSON and tables retain:

- Every outer held-out observation, prediction, residual, group and selected lambda.
- Every inner fold's error for each lambda and the pooled inner selection loss.
- Inner and outer train/test sample IDs, group sets, counts and SHA256 receipts.
- Training marker means/scales, selected columns, exclusions, PC scale and loading hashes, and adjustment transformations.
- Complete per-marker outer-fold screening and coefficient-stability records.
- Input hash, Python/NumPy versions, implementation hash, settings, equations and references.

The input contents, seed and declared procedure are sufficient to regenerate the fold-fitted PCA loadings. Loading hashes identify the fitted arrays without duplicating every loading matrix in the table export. No full-cohort fit is presented as external validation, and no new cohort is created by resampling.

The shipped [`examples/phenotype_validation.json`](../examples/phenotype_validation.json) contains synthetic data. Run it with the configured application Python:

```bash
python research_cli.py --request examples/phenotype_validation.json --output demo_results/prediction_validation
```

Use a new output directory for each run. The example request has the ordinary `module: method_library` envelope and includes its actual matrix contents; application-local dataset IDs are not portable input files.

## 中文操作说明

先选一个连续表型及原始基因型列，再确定验证目标。随机材料留出用于评价当前群体中的新材料预测；已有家系、群体或独立分组时，可选择整组留出，并提供与材料 ID 对齐的分组表。两层交叉验证均保持组完整，分组不足会明确提示。

默认保留全部训练有效标记，不自动挑选显著位点。填补、标准化、PCA 和岭参数均在各自训练折内重新计算。已用全体材料计算的 PC 或根据全体表型选出的特征，不应直接作为严格验证的外部协变量。报告中的预测误差、标记系数变化和筛选频率分别展示，不合并成“因果排名”。

## Method sources

1. Roberts et al. **Cross-validation strategies for data with temporal, spatial, hierarchical, or phylogenetic structure.** *Ecography* **40**, 913–929 (2017). [doi:10.1111/ecog.02881](https://doi.org/10.1111/ecog.02881).
2. Varma and Simon. **Bias in error estimation when using cross-validation for model selection.** *BMC Bioinformatics* **7**, 91 (2006). [Original article](https://pmc.ncbi.nlm.nih.gov/articles/PMC1397873/).
3. Hoerl and Kennard. **Ridge Regression: Biased Estimation for Nonorthogonal Problems.** *Technometrics* **12**, 55–67 (1970). [doi:10.1080/00401706.1970.10488634](https://doi.org/10.1080/00401706.1970.10488634).

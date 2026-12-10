# Ordered phenotype association

The local ordinal module fits the observed ordered categories directly. It uses an unpenalized cumulative logit or probit model with explicitly supplied covariates and one prespecified marker at a time. It reports adjusted association, category probabilities and model diagnostics. The module uses NumPy and SciPy and introduces no additional runtime dependency.

## Choose the observation model

Select this route when the outcome has a declared order, such as absent, mild, moderate and severe. Distances between category labels are not assumed equal. A positive coefficient moves probability toward higher categories in the supplied `category_order`. Changing the biological favourable direction does not change that coefficient's statistical definition.

This implementation assumes independent observations. Set `independent_samples_confirmed: true` only when that assumption matches the design. Kinship matrices are rejected. A covariance-adjusted linear scan upstream does not transfer its covariance adjustment into this ordinal model; adding supplied PCs as covariates does not model residual kinship or repeated measurements. POLMM is a reference for the separate ordinal mixed-model problem, not the engine executed here. Related or repeated materials require an appropriate ordinal mixed-model route.

## Inputs

| Field | Content |
|---|---|
| `sample_ids` | Unique original IDs, in the order used by every matrix and outcome. |
| `outcome` | One label per sample. Labels can be finite numbers or nonempty strings. Missing values use JSON `null`. |
| `category_order` | Explicit list of 2–10 distinct category labels, from low to high. Numeric order is not inferred. Every listed category must remain observed after filtering. |
| `genotype` | Sample-by-marker numeric matrix. Dosage or carrier values must lie in [0, 2]; the supplied encoding is retained. |
| `marker_ids` | Unique original IDs for 1–64 local, declared marker hypotheses. |
| `covariates`, `covariate_names` | Optional sample-by-covariate matrix and unique names, up to 12 columns. Do not include an intercept or redundant constant. |
| `trait`, `unit` | Optional descriptive text. Coefficients remain log cumulative odds or latent probit shifts, not differences between numeric category scores. |
| `provenance` | Optional finite JSON object preserving input sources, selection rule and experimental design. |

The analysis accepts 12–5,000 input observations subject to residual dimension, numerical and output budgets. A submitted set of markers shares the same listwise-complete cohort. `missing_policy: error` is the default; `complete_case` explicitly removes rows missing any selected outcome, marker or covariate and retains excluded sample IDs. Categories are never merged to make a fit run.

## Model and estimation

For the declared ordered category index \(Y_i\),

```math
P(Y_i\leq k)=F(\alpha_k-x_i^T\beta),\qquad
\alpha_0<\cdots<\alpha_{K-2}.
```

The category probability is the difference between adjacent cumulative probabilities. `F` is logistic for `logit` and standard normal for `probit`. Boundary cutpoints are minus and plus infinity. The predictor matrix has no intercept: thresholds identify the location.

The negative category log likelihood is minimized by BFGS with an analytic gradient. A first cutpoint plus cumulative softplus gaps maintains ordering. Predictors are centered and scaled for numerical fitting; coefficients, standard errors and cutpoints are returned in original predictor coordinates. No ridge penalty, continuity correction, imputation or automatic category collapsing is applied. The published cumulative-link construction and its interpretation follow [McCullagh (1980)](https://doi.org/10.1111/j.2517-6161.1980.tb01109.x); sign conventions also agree with the [official MASS `polr` documentation](https://stat.ethz.ch/R-manual/R-devel/library/MASS/html/polr.html).

Each marker is compared with the common covariate-only null on exactly the same complete observations:

```math
D_j=2\{\ell(C,x_j)-\ell(C)\},\qquad
D_j\mathrel{\dot\sim}\chi^2_1.
```

The one-degree-of-freedom reference and normal Wald intervals are asymptotic. The fitted effect's standard error comes from the inverse observed information. In the logit model, `exp(beta)` is the cumulative odds ratio for a higher category per supplied genotype unit. Probit effects are latent standard-normal location shifts and have no odds-ratio output. These are association estimates, not Bayesian posteriors or identified causal effects.

Bonferroni and BH results count every submitted local hypothesis; a nonestimable fit has no displayed P or adjusted value and counts as P=1 in the BH family. This does not convert a previously selected GWAS shortlist into an independent confirmatory sample or a genome-wide testing family.

## Settings and their roles

| Setting | Default | Role |
|---|---|---|
| `link` | `logit` | Observation-model choice; `probit` is an alternative latent-error distribution. It is not selected by the smallest association P value. |
| `confidence_level` | 0.95 | Coverage level for pointwise asymptotic Wald intervals. |
| `missing_policy` | `error` | Either stop on missing values or explicitly use `complete_case`. |
| `max_iter` | 500 | Numerical BFGS iteration limit, from 1–1,000. |
| `tolerance` | 0.0000001 | Numerical gradient tolerance, from 0.0000000001–0.001. |
| `parallel_slopes_diagnostic` | `true` | Fit threshold-specific binary models and inspect the common-slope assumption. |
| `independent_samples_confirmed` | `false` | Required design confirmation. The analysis will not run until explicitly true. |

Iteration and rank tolerances are numerical controls, not biological effect parameters. A fit needs a finite likelihood, a small total and per-observation score and positive observed information. The information eigenvalue ratio must exceed 0.0000000001. The output preserves optimizer success, message, iteration count, score, information eigenvalues and conditioning. Numerical convergence does not establish model adequacy.

## Diagnostics and partial results

An LP searches for an order-preserving recession direction in which every observed category interval expands or remains fixed, with a strict improvement for at least one observation. A positive certificate prevents ordinary MLE inference. This is a sufficient separation check; it is not presented as an exhaustive characterization of all irregular ordinal likelihoods. Failed LP checks, exhausted optimization, singular information, constant markers and marker–covariate collinearity receive explicit statuses without ordinary coefficients, confidence intervals or P values. Valid markers remain available, and the overall calculation is `partial` whenever any marker is not estimable.

The common-slope diagnostic fits the binary response `Y>k` at each threshold and stacks per-observation scores. Its covariance retains cross-threshold dependence for the same original samples:

```math
\widehat V=A^{-1}\left(\sum_i s_i s_i^T\right)A^{-T},\qquad
W=(R\hat b)^T(R\widehat V R^T)^{-1}(R\hat b).
```

The sensitivity matrix uses observed binary likelihood derivatives, including the residual-dependent term for probit. The result is named `sample_clustered_parallel_slopes_wald`; it is a separately specified sandwich diagnostic, not an exact reproduction of the [Brant (1990) test](https://doi.org/10.2307/2532457). The estimating-equation covariance follows [Stefanski and Boos (2002)](https://doi.org/10.1198/000313002753631330). A binary outcome has no cross-threshold assumption to test. Separation or singular covariance in a threshold fit produces an unavailable diagnostic, not a successful assumption check.

Category counts are retained. The display flag for fewer than five observations in any category is a small-cell warning only; five is not a calibration threshold or a guarantee of valid asymptotics. Model adequacy, rare carrier support, omitted structure and a prior selection step need their own assessment. Fitted category probabilities describe the analysis observations and are not held-out prediction performance.

## Results and replay

`rows` and `tables.marker_tests` contain local marker effects, standard errors, confidence bounds, LRTs, multiplicity summaries and fit statuses. Other tables contain coefficients, original-coordinate thresholds, per-sample category probabilities and numerical/common-slope diagnostics. Source metadata, explicit category order, complete-case IDs, configuration and a canonical input hash accompany the output. JSON retains exact identifiers; direct CSV export prefixes spreadsheet-active text cells for display.

The [synthetic CLI request](../examples/ordinal_association.json) is a complete `method_library` envelope. Run it from the source directory in its configured environment:

```bash
python research_cli.py --request examples/ordinal_association.json --output demo_results/ordinal_new
```

Use a new output directory. Application-local current-dataset or saved-run selectors are resolved by the workstation before calculation; portable CLI replay contains the actual original input values.

## Verification record

The portable suite contains 34 checks, including independent likelihood gradients, binary logistic reduction, order reversal, label recoding, probability sums, missingness, family size, rank, separation, iteration exhaustion, source immutability and partial export. The threshold diagnostic is independently reconstructed from binary estimating equations with numerically differentiated sensitivities; dropping cross-threshold score products changes that result.

The 180-observation synthetic example was also fitted with R 4.5.2 and MASS 7.3.65 `polr`, using `Hess=TRUE`, `maxit=1000` and `reltol=0.000000000001`. Across coefficients and thresholds, maximum absolute differences were 0.00000000916 for logit and 0.0000000320 for probit. Maximum fitted-probability differences were 0.00000000501 and 0.0000000114. No runtime dependency on MASS is introduced; frozen reference values are checked in the portable suite.

A finite synthetic assessment used seed 20261022, 160 independent observations per repetition, four categories, one covariate and one prespecified dosage marker. It ran 100 repetitions for each link and each true marker coefficient, 0 and 0.5. All 400 fits completed. At a 0.05 nominal threshold, each null scenario rejected 8/100; the exact 95% binomial interval was [0.0352, 0.1516]. Nominal 95% coefficient-interval coverage was 93/100 and 97/100 for the logit null and alternative, and 92/100 and 99/100 for probit. These finite counts describe the declared scenarios and sampling precision; they do not establish calibration at stringent GWAS thresholds, for selected candidates or for related plant materials.

## 中文操作说明

先确认样本相互独立，再按从低到高的顺序填写类别。类别可以叫“无、轻、中、重”，不要求编码成等距数字。选择原始表型、预先声明的局部标记和需要调整的协变量后运行。正效应表示更倾向于较高类别；是否有利由性状的生物学定义决定。

结果先看各类别样本支持、估计状态和共同斜率诊断，再看效应及区间。logit 的优势比与 probit 的潜在尺度系数分别解释。关联扫描筛出的候选在同一材料上复用时属于模型敏感性分析，不能写成独立验证。材料存在亲缘或重复测量时，应选择相应的混合模型；本页不会使用或继承上一步的 K 矩阵。

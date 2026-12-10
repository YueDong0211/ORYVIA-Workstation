# One-locus haplotype category analysis

This analysis tests whether the mutually exclusive categories of one declared locus jointly explain a quantitative phenotype after covariate adjustment. It reports one global test, each estimable category contrast against a declared reference, the observations supporting those contrasts, and the exact analysis cohort.

The input is one category label per sample. A category may describe a supplied haplotype class or another explicitly defined locus class. An arbitrary collection of correlated carrier columns does not define these categories. The module does not phase variants or construct haplotype blocks. Pattern grouping elsewhere in ORYVIA identifies identical observed columns; it is a different operation from the categorical test here.

## Input and calculation

Provide `sample_ids`, `outcome` and `categories` in the same original sample order. Each sample ID is unique. A category is a nonempty string, and `null` denotes a missing category or numeric observation. Optional `category_order` lists every observed category exactly once; `reference` selects a category from that list. Without a supplied order, first occurrence defines the order. Without a reference, the first category remaining after the declared filtering rules is used and recorded.

Optional covariates use `covariates` and `covariate_names`. The intercept is added automatically. Constant or dependent nuisance columns must be resolved explicitly. `trait`, `locus_id`, `unit` and `provenance` preserve the interpretation and source. The example request contains simulated observations only.

An optional `kinship` is a full symmetric positive semidefinite matrix aligned to the original `sample_ids`. The original matrix is checked before any phenotype exclusions, then subset to the exact complete-case indices and normalized to mean diagonal one. The supplied covariance fraction can be fixed, or fitted under the covariate-only null model using the existing ORYVIA bounded REML implementation. The fitted covariance is held constant in both nested models; category P values do not select the variance parameter. [Kang et al., 2010](https://doi.org/10.1038/ng.548).

For nuisance design $C$ including an intercept and non-reference category indicators $H$, the models are

```math
\mathcal M_0:y=C\gamma+\epsilon,\qquad
\mathcal M_1:y=C\gamma+H\beta+\epsilon,\qquad
\epsilon\sim N(0,\sigma^2\Omega).
```

Both models use the same samples and covariance shape. After whitening by $\Omega^{-1/2}$, singular value decompositions give the design ranks, fitted subspaces and residual sums of squares. Let $r_0$ and $r_1$ denote the null and full design ranks. For $q=r_1-r_0>0$ and $\nu=n-r_1>0$,

```math
F=\frac{(\mathrm{RSS}_0-\mathrm{RSS}_1)/q}{\mathrm{RSS}_1/\nu}.
```

The reference is $F_{q,\nu}$ under the Gaussian model with known covariance shape. When the covariance shape is estimated by null REML, this is a conditional plug-in approximation; uncertainty in the variance-component estimate is not integrated. The nested residual-sum-of-squares comparison follows the standard [partial F test](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.RegressionResults.compare_f_test.html).

The requested category degrees of freedom are the number of originally declared categories minus one. The reported `estimable_df` is the actual added design rank. If adjustment makes category columns dependent, or complete-case/support filtering removes a category, `full_category_test` is false and the result describes only the remaining estimable subspace. A coefficient is displayed only if its contrast lies in the design row space. Other coefficients remain unavailable instead of inheriting arbitrary pseudoinverse values.

Each estimable category contrast is restored to the original phenotype unit. Its standard error uses the full-model residual variance and its confidence interval uses the Student reference with $\nu$ residual degrees of freedom. These intervals and category P values are pointwise. The single-locus global test is not a correction across many requested loci, and it does not establish causal effects. A study using multiple loci or categories selected from these results must declare the corresponding testing family and adjustment strategy.

## Settings and computational scope

| Setting | Meaning and source |
|---|---|
| `mode` | `default`, `manual` or `data_driven` records the interface choice. Default and data-driven modes both use null REML when K is supplied; neither searches for the smallest category P value. |
| `confidence_level` | Requested pointwise coverage, default 0.95; it does not change the global test. |
| `min_category_n` | Declared minimum complete-case support, default 1. Increasing it excludes categories and their samples; that changes the comparison population. |
| `kinship_h2` | `null_reml` or a fixed fraction in [0, 0.999999]. Without K the fraction is zero. Data-driven mode with K requires `null_reml`. |
| `grid_points` | Null REML numerical path resolution, default 21 and supported range 11–101. It is not a biological or significance threshold. |

The local-workstation limits are 6,000 original samples, 64 categories, 64 nuisance covariates and one million design cells. Full-kinship PSD checking and REML support at most 1,000 original samples. These are computational limits rather than statistical support thresholds. A result with zero residual variation, no residual degrees of freedom or no estimable category subspace retains its diagnostics and reports no F P value. It is saved as partial.

## Outputs and replay

`analyze(payload, config=None, outdir=None)` returns JSON-compatible `summary`, `rows`, `tables`, `diagnostics`, equations and references. `validate_input()` performs the input/settings checks, and `example()` supplies an explicitly synthetic request. The tables contain the global test, category contrasts, support counts, excluded samples with reasons, and original-scale observed/fitted/residual values. Source and analysed sample IDs, input SHA256, the reference, covariance path, numerical rank tolerances and parameter choices accompany the result. Input contents are not modified.

The example is a complete CLI envelope:

```bash
python research_cli.py --request examples/hap_omnibus.json --output demo_results/hap_omnibus
```

Use a new output directory. The method-library adapter also provides the common saved record, table export and result archive.

## 中文操作要点

每行对应一个材料，准备材料 ID、同一位点的类别和定量表型；需要调整的协变量另列。先确认类别定义和参照类别，再查看整体检验，随后读取具体类别相对参照的效应与区间。类别间必须互斥，不能把多个独立的 0/1 携带列直接当作一个位点的类别。

缺失表型、缺失类别及缺失协变量按同一材料索引排除。支持度过滤会缩小分析范围，结果中保留被排除的材料和类别。协变量与类别混杂时，结果会区分可估计的整体子空间与不可估计的单个对比。已有表型为有序病级时，应先确定按数值评分还是采用有序表型模型；此处的定量 Gaussian 模型不会自动替代有序模型。

## Verification

`hap_omnibus_tests.py` compares coefficients, standard errors and the global statistic with an independent dense GLS oracle. The suite also checks reference changes, label/order changes, binary-test equivalence to squared t, exact complete-case/K alignment, invalid original K rows hidden behind phenotype missingness, affine scale changes, deficient category ranks, support filtering, finite JSON output and source immutability. The included tests verify calculation and input contracts; they do not constitute biological replication.

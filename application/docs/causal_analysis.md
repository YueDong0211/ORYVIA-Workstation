# Bayesian effects and causal analysis

ORYVIA provides three complementary estimates: an adjusted association effect, its empirical-Bayes posterior, and an explicitly defined causal contrast. Select the estimate that matches the study question. A P value describes compatibility with a null model; it does not measure effect magnitude. A posterior mean estimates an unknown effect conditional on the likelihood, prior and supplied data. [Wasserstein and Lazar, 2016](https://doi.org/10.1080/00031305.2016.1154108); [Stephens, 2017](https://doi.org/10.1093/biostatistics/kxw041)

| Question | Route | Main output |
|---|---|---|
| How large is the adjusted genetic association? | GLM, GLS/MLM or FarmCPU | Effect, SE, testing family and diagnostic plots. |
| What association magnitude and direction are supported after shrinkage? | Empirical Bayes or native mash | Posterior mean, credible interval and probability of exceeding a meaningful effect threshold. |
| What is the average outcome contrast under a defined binary exposure intervention? | Bayesian g-formula | Sample-standardized ATE or ATT, posterior interval, threshold probabilities and support diagnostics. |
| How does a defined binary exposure contrast vary with pre-exposure covariates? | Native BCF | Nonlinear conditional mean contrasts and draw-by-draw sample-standardized ATE or ATT, with chain diagnostics. |
| Do paired exposure/outcome GWAS support an exposure-to-outcome effect beyond shared genetic factors? | Native CAUSE | Gamma posterior and a separate sharing-versus-causal predictive comparison. |

Pattern grouping remains an optional representation of identical observed carrier columns. Bayesian estimation and the causal routes do not require the name Hap or Pattern. An inseparable carrier group does not resolve which member produces a response. The causal routes are alternative analyses selected by the exposure definition and available data, rather than successive corrections that turn an association posterior into a causal effect.

## 1. Individual data: Bayesian g-formula

Open **Methods → Bayesian causal standardization**. Use the current aligned phenotype dataset or upload the JSON template. Select one continuous outcome, one original binary exposure and an explicit set of pre-exposure covariates. Dosages are not automatically converted into a binary exposure. Binary outcomes require a different likelihood and are not accepted by this continuous-outcome route.

For sample $i$, let $A_i\in\{0,1\}$ denote the exposure, $C_i$ the selected pre-exposure covariates, and $Y_i$ the outcome. Define a Gaussian outcome model with optional exposure–covariate interactions:

```math
Y_i=d(A_i,C_i)^\top\beta+\epsilon_i,\qquad
\epsilon_i\sim N(0,\sigma^2),\qquad
p(\beta,\sigma^2)\propto 1/\sigma^2.
```

With design matrix $D$, full column rank $p$, $\nu=n-p$ and $s^2=\|y-D\widehat\beta\|^2/\nu$, a linear contrast has the exact reference-prior posterior

```math
\ell^\top\beta\mid\mathcal D
\sim t_\nu\!\left(\ell^\top\widehat\beta,
s\sqrt{\ell^\top(D^\top D)^{-1}\ell}\right).
```

The second argument is the Student scale, not its standard deviation. The implementation uses scaled variables and an SVD factorization, then restores the outcome unit. The reference prior has no user-selected prior variance; it requires a full-rank design and positive residual variation. Its posterior location equals OLS for this design. This route supplies counterfactual standardization and posterior probability statements; it does not add another empirical-Bayes shrinkage step. [Gelman et al., 2013, Chapter 14](https://sites.stat.columbia.edu/gelman/book/)

Numerical transformations must preserve this posterior. With an intercept and a positive change of outcome unit $Y_i'=a+bY_i$, the contrast location and Student scale satisfy $\widehat\tau'=b\widehat\tau$ and $s_\tau'=bs_\tau$; a common offset $a$ cancels. Threshold probabilities are unchanged when the practical threshold is also multiplied by $b$. The implementation subtracts a represented anchor before rescaling to retain differences around a large common origin. Opposite extreme values that overflow the anchor subtraction use bounded original coordinates. Residual RMS is evaluated in normalized coordinates before restoring the unit, avoiding unnecessary squaring of extreme physical units. Exact representable origin shifts, positive unit changes, and comparison with an independent normal-equation solution are regression-tested in `causal_inference_tests.py`. These are numerical invariants of the stated model, not additional identification assumptions or a new statistical model. Input rounding that has already erased a difference cannot be reversed.

For target set $\mathcal T$, standardization uses

```math
\ell_{\mathcal T}=\frac{1}{|\mathcal T|}
\sum_{i\in\mathcal T}[d(1,C_i)-d(0,C_i)],\qquad
\tau_{\mathcal T}=\ell_{\mathcal T}^\top\beta.
```

ATE averages over all complete analysed subjects; ATT averages over exposed subjects. Their target sets remain fixed during calculation. With interactions, their averages can differ. Per-subject conditional mean contrasts have **pointwise** intervals; these are neither realized individual treatment effects nor simultaneous intervals. Missing inputs are excluded by a recorded complete-case rule. Repeated subjects and unsupported correlated-observation designs are rejected.

Causal interpretation requires consistency of the exposure definition, conditional exchangeability, positivity and an adequate outcome model. Record the study design and adjustment rationale. Fitted propensity-score ranges and covariate balance help assess support; they do not establish those assumptions. With unspecified design, the result is labelled a standardized conditional contrast. No mediator intervention is specified here: the intended causal estimand is a **total effect**, rather than a mediator-specific direct effect. [Keil et al., 2018](https://doi.org/10.1177/0962280217694665); [Hernán and Robins, 2020](https://miguelhernan.org/whatifbook)

### Subject influence and unequal residual variance

Each g-formula result includes `diagnostics.target_influence`. This calculates how much the reported standardized contrast changes when each subject is removed from model fitting. The original target set and its covariate distribution remain fixed, including for ATT and exposure–covariate interactions. Re-averaging over the remaining subjects would mix fit sensitivity with a change of research target.

Let $e=y-D\widehat\beta$, $h_i=d_i^\top(D^\top D)^{-1}d_i$, and $w=D(D^\top D)^{-1}\ell_{\mathcal T}$. When the deleted design remains full rank, the case-deletion identity gives

```math
\widehat\tau_{(-i)}-\widehat\tau
=-\frac{w_i e_i}{1-h_i},\qquad
r_i=\frac{e_i}{s\sqrt{1-h_i}},\qquad
\mathrm{Cook}_i=\frac{r_i^2h_i}{p(1-h_i)}.
```

The table retains subject identifiers, raw residuals, leverage, internally studentized residuals, Cook distance and the deleted-fit target contrast. Cook distance describes influence on the entire coefficient vector; the target change describes influence on this ATE or ATT. Neither statistic triggers deletion. [Cook, 1977](https://doi.org/10.1080/00401706.1977.10489493)

The same quantities yield a heteroskedasticity-consistent sampling standard error:

```math
\widehat{\mathrm{SE}}_{\mathrm{HC3}}(\widehat\tau)
=\left[\ell_{\mathcal T}^{\top}(D^{\top}D)^{-1}D^{\top}
\operatorname{diag}\!\left\{\frac{e_i^2}{(1-h_i)^2}\right\}
D(D^{\top}D)^{-1}\ell_{\mathcal T}\right]^{1/2}
=\left[\sum_i\left(\frac{w_ie_i}{1-h_i}\right)^2\right]^{1/2}.
```

This diagnostic permits independent residuals with unequal variance under an adequate conditional mean. It is displayed separately from the Gaussian reference-prior posterior and its Student scale. Their ratio compares two uncertainty calculations; it has no automatic acceptance threshold. HC3 supplies neither a Bayesian posterior nor an exact finite-sample interval, and it does not address unmeasured confounding, kinship, model selection or target-population sampling uncertainty. [MacKinnon and White, 1985](https://doi.org/10.1016/0304-4076(85)90158-7); [statsmodels HC3 definition](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.HC3_se.html)

The implementation reuses the existing thin SVD in $O(np)$ work without forming an $n\times n$ hat matrix. A denominator $1-h_i\leq64\epsilon_{\mathrm{machine}}\max(n,p)$ is numerically unresolved, not a threshold for biological relevance. Such rows remain in the output, and the full HC3 summary becomes unavailable rather than silently dropping them. Physical-scale overflow is likewise recorded. The original posterior remains available when its own conditions hold. Independent tests compare the diagnostic with literal raw-scale deleted-data refits and a dense sandwich calculation for ATE and ATT, with and without interactions; they also cover complete-case alignment, unit changes, a rank-deficient deletion and unequal residual variance.

## 2. Individual data: Bayesian causal forests

Open **Methods → Bayesian causal forest**. The native `bcf 2.0.2` route uses the same continuous outcome, original binary exposure and recorded pre-exposure covariate roles as the g-formula, with separate tree ensembles for prognosis and effect heterogeneity:

```math
Y_i=\mu(C_i,\widehat\pi_i)+A_i\tau(C_i)+\epsilon_i,
\qquad \epsilon_i\sim N(0,\sigma^2),\qquad
\tau_{\mathcal T}^{(s)}=\frac{1}{|\mathcal T|}\sum_{i\in\mathcal T}\tau^{(s)}(C_i).
```

ATE averages each posterior draw over all admitted subjects; ATT uses exposed subjects. The interval is computed from those averages, preserving within-draw dependence. The propensity estimate enters the prognostic ensemble. This follows the BCF construction of [Hahn, Murray and Carvalho (2020)](https://doi.org/10.1214/19-BA1195), which separates regularization of prognosis and effect heterogeneity. It is an alternative outcome model for the declared contrast, with the same consistency, exchangeability and positivity requirements.

Built-in propensity estimates use cross-fitted logistic MAP fits with training-fold covariate scaling and no outcome input. The coefficient prior SD of 2.5 is an explicit modelling preset. Supplied scores must align with every original sample and lie strictly between zero and one. The MCMC intervals condition on those scores; propensity-estimation uncertainty is not integrated.

The route accepts 30–2,000 complete independent subjects, at least ten in each exposure group and 1–32 pre-exposure covariates. It does not fit a kinship covariance. Default tree counts of 200 and 50 follow the [BCF package](https://cran.r-project.org/web/packages/bcf/bcf.pdf); four chains and 2,000 burn-in plus 2,000 retained draws are editable computation presets. Native defaults govern the remaining tree and variance priors. The native fit, requested settings and package version are saved. Rank-normalized R-hat and bulk/tail effective sample sizes are checked for the standardized effect, residual scale and each subject's conditional contrast. The implementation requires R-hat ≤ 1.01 and each ESS ≥ 100 times the number of chains for `complete` status. Draw count alone does not determine that status. [Vehtari et al., 2021](https://doi.org/10.1214/20-BA1221)

In the 120-subject synthetic example, four BCF chains used 200 prognostic and 50 effect trees. The prespecified checks required maximum rank-normalized R-hat at most 1.01 and minimum bulk and tail ESS of 400 across 122 summaries. With 2,000 burn-in and 2,000 retained draws per chain, maximum R-hat was 1.021732 and minimum bulk ESS was 137.53. With the same data and seed and 4,000 burn-in and 8,000 retained draws per chain, maximum R-hat was 1.003910, minimum bulk ESS 711.13 and minimum tail ESS 2,012.04. These values measure chain mixing for this example. [BCF implementation](../bayesian_causal_forest.py)

## 3. Paired GWAS/QTL summaries: native CAUSE

Open **Methods → Bayesian Mendelian randomization · CAUSE**. Download the template and provide matched SNP identifiers, both effect/SE arrays, both allele pairs, exposure/outcome units, assembly and population descriptions, sample-overlap information and the provenance of the LD-pruned sets. The **Simulated data · 100,000 SNP** button generates an independent synthetic pair only on selection. Its true coefficient is 0.4 outcome units per exposure unit. The nuisance fit uses all 100,000 markers. The first 200 markers with exposure P < 0.001 form the fit set, selected without the outcome. Run the same demonstration from the workstation CLI with `python research_cli.py --example bayesian_mr_cause --output cause-demo` in a new output directory. Both routes use the native CAUSE profile. A Hap shortlist or recovered marginal posterior cannot supply the paired GWAS inputs.

The adapter aligns non-palindromic biallelic SNPs. Swapped outcome alleles reverse the outcome coefficient; strand complements are handled explicitly. Ambiguous A/T and C/G SNPs, non-SNV records, allele mismatches and missing effects receive exclusion records. Assembly identifiers must match. The workflow requires at least 100,000 usable, broadly selected LD-pruned variants for nuisance estimation, following the upstream recommendation, plus a separately supplied LD-pruned fit set. Pruning itself must come from genotype/LD data and is not inferred from effect estimates.

CAUSE models

```math
\beta_{Yj}=\gamma\beta_{Mj}+Z_j\eta\beta_{Mj}+\theta_j,
\qquad Z_j\sim\mathrm{Bernoulli}(q).
```

Here $\gamma$ is the exposure-to-outcome coefficient, $\eta$ represents a shared-factor contribution and $\theta_j$ represents uncorrelated pleiotropic effects. The sharing model fixes $\gamma=0$; the causal model estimates it. The default $q\sim\mathrm{Beta}(1,10)$ follows CAUSE. The official implementation estimates nuisance distributions and sample-overlap correlation, selects its gamma/eta prior scale from the data, and fits its adaptive posterior grid. ORYVIA calls that implementation in the private R library. [Morrison et al., 2020](https://doi.org/10.1038/s41588-020-0631-4); [pinned official source](https://github.com/jean997/cause/tree/6257e6c66e6c1518c8750d1e4d2b4d6e42644fa5)

The default exposure-selection threshold is $P<0.001$. At least five selected variants must pass the declared threshold, and at least five selected variants must also have exposure $P<0.001$, as required by the native fitter. The second condition remains in place when a manual threshold is less restrictive. Manual thresholds and beta-prior parameters are saved with the result; they are not optimized to maximize evidence for a causal conclusion. Nuisance fitting must converge.

The gamma interval comes from the native marginal grid. ORYVIA integrates saved bin probability masses for the posterior mean, dispersion and threshold probabilities, and checks the quantiles against native `summary()`. This retains CAUSE's adaptive-grid approximation. ELPD and its comparison P value remain separate from the posterior: the comparison P value is not a probability that the exposure is causal. Native fit and nuisance RDS files, logs, harmonized data, selected IDs and hashes accompany the downloadable run archive.

### Optional native environment

<!-- workstation-source-only -->
The current Windows private-core workstation includes Python, R and its locked core R profile. BCF and CAUSE use explicit optional profiles. Check the selected profile and installed versions before running either method. For BCF, use `SETUP.ps1 -Bayesian` on Windows or `bash SETUP.sh --bayesian` on Linux/macOS. For CAUSE, use the existing setup entry:

```powershell
.\SETUP.ps1 -Cause
```

```bash
bash SETUP.sh --cause
```

Native R and a suitable C++ toolchain are required for a source build: Rtools for Windows, Command Line Tools for macOS, or the cluster's R/C++ modules on Linux. Setup verifies the fixed upstream source hash, installs missing dependencies into the application library and records their versions. CAUSE 1.2.0.0335 is paired with **loo 2.4.1**, whose numeric comparison interface matches the pinned CAUSE implementation. Windows source builds use temporary ASCII paths for the runtime and compiled dependencies, then install the resulting binary into the selected application library; the original paths and environment are restored after the build. Ordinary startup never installs packages. Healthy pinned installations are reused offline.
<!-- /workstation-source-only -->

For the independent CLI, select compatible native R packages and set the library location using the [GenoEffects installation guide](https://github.com/YueDong0211/GenoEffects/blob/v0.1.0/README.md). Run the chosen method to verify native computation. CAUSE remains GPL-2.0-or-later, loo GPL-3.0-or-later and BCF GPL-3. This public edition uses the [author’s source and binary terms](../../LICENSE). Earlier MIT grants apply to their covered material. Third-party terms remain separate.

Native execution was verified on **Windows x64, R 4.5.2** using both the official LDL/CAD example and a separate 100,000-variant simulation. The October check below covered Windows. See the [operating report](../../docs/OPERATING_REPORT.md) for subsequent Linux verification and optional dependencies. The compact [validation record](causal_validation.json) reports source hashes, software versions, posterior summaries and the numerical agreement between the native and exported distributions.

## 4. Effect thresholds and interpretation

For a raw contrast $\tau$, favourable direction $d\in\{-1,1\}$ and meaningful threshold $\delta\geq0$, the g-formula and CAUSE routes report

```math
P(d\tau>\delta\mid\mathcal D),\quad
P(-\delta\leq d\tau\leq\delta\mid\mathcal D),\quad
P(d\tau<-\delta\mid\mathcal D).
```

Specify the threshold in the stated effect unit. It expresses the research question and is not selected from the smallest P value. BCF currently reports the probability that the raw contrast is positive and its posterior interval; its configuration does not include a nonzero practical-effect threshold. Association ranks, recovered association effects and causal results retain distinct estimands and source records. A posterior estimates an unknown effect; experimental design and identification determine what that effect represents.

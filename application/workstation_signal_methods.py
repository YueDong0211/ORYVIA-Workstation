"""Local HTTP catalogue extension. Intentionally outside the standalone science registry."""
import copy
import hashlib
import json
from functools import lru_cache
from pathlib import Path

import workstation_contrast_plan
import workstation_grouped_tree
import workstation_sample_allocation

DECISION_MODULES = {owner.METHOD: owner for owner in (
    workstation_grouped_tree, workstation_sample_allocation, workstation_contrast_plan)}

@lru_cache(maxsize=1)
def methods():
    import finemap, contributions, network_evolution, ordered_signal_workbench, regional_signal_contrasts, workstation_tail_intervals, workstation_measurement_qc
    import workstation_og_prior, workstation_rsi
    import workstation_variance_association, workstation_population_bias, workstation_allelic_balance, workstation_drift_diagnostics, workstation_background_likelihood, workstation_effect_relevance, workstation_repeatability, workstation_count_shape, workstation_normalization_review, workstation_variance_forecast, workstation_trait_projection, workstation_quantitative_table, workstation_reference_filter
    modules=[workstation_og_prior,finemap,contributions,network_evolution,ordered_signal_workbench,regional_signal_contrasts,workstation_tail_intervals,workstation_measurement_qc,workstation_rsi,workstation_variance_association,workstation_population_bias,workstation_allelic_balance,workstation_drift_diagnostics,workstation_background_likelihood,workstation_effect_relevance,workstation_repeatability,workstation_count_shape,workstation_normalization_review,workstation_variance_forecast,workstation_trait_projection,workstation_quantitative_table,workstation_reference_filter]
    out={}
    for module in [*modules, *DECISION_MODULES.values()]:
        for k,v in module.WORKBENCH.items():
            if k in out:raise RuntimeError('Repeated method ID: '+k)
            out[k]=v
    return out

LINKS={'population_bias':['variance_association','paired_allelic_balance','ancestral_variance','cohort_meta'],'paired_allelic_balance':['population_bias','variance_association','measurement_qc'],'ancestral_variance':['population_bias','bayesian_phylogeny','regional_signal_contrasts'],'variance_association':['population_bias','paired_allelic_balance','measurement_qc','generalized_kinship','cohort_meta','regional_ld_sensitivity'],'recursive_model_review':['nested_stacking','measurement_qc'],'orthogroup_prior_refit':['posterior_value','list_risk','pair_identifiability'],'measurement_qc':['ordered_effect_filter','regional_signal_contrasts','regional_ld_sensitivity','cohort_meta','sample_identity'],'external_tail_intervals':['posterior_check','regional_signal_contrasts','cohort_meta'],'ordered_effect_filter':['regional_signal_contrasts','matched_filter','spectral_signal'],
'regional_signal_contrasts':['ordered_effect_filter','matched_filter','regional_ld_sensitivity','cohort_meta'],
'regional_ld_sensitivity':['bayesian_sparse','regional_colocalization','pair_identifiability','conditional_joint','cohort_meta'],
'sparse_operator_recovery':['sparse_calibration','mobius_contributions','spectral_signal'],
'mobius_contributions':['nested_stacking','pair_identifiability','sparse_operator_recovery'],
'synteny_retention':['bayesian_phylogeny','functional_evidence'],
'phase_order':['spectral_signal','ordered_effect_filter'],
'bond_percolation':['fixed_graph_risk','attachment_comparison'],
 'attachment_comparison':['bond_percolation','regulatory_network'],
 'grouped_decision_tree':['phenotype_validation','recursive_model_review','bayesian_causal_forest','pair_identifiability'],
 'stratified_sample_allocation':['observation_likelihood','pair_identifiability'],
 'contrast_support_plan':['pair_identifiability','bayesian_joint','observation_likelihood']}

FORMULA_CONTEXT = {
    "recursive_model_review": [
        "L_ic: loss of version c for observation i; g: independent confirmation group; 0: incumbent; delta: practical group gain; h: largest accepted group harm.",
        "The loss scale and unit are shared across all groups. Regret and gain use the original loss unit. Probabilities are dimensionless.",
        "Lock versions, thresholds and the full confirmation roster before seeing its losses. Each evaluation requires representative independent groups. The sign test concerns the chance of group improvement, not the mean effect."],
    "regional_ld_sensitivity": [
        "z: signed summary scores. R: marker correlation on the same allele-oriented axis. S: score-noise covariance. v: isotropic extra variance. W_j: prior variance of the standardized signal. pi_0 and pi_j: model and conditional location priors. q_bk, lambda_bk: LD eigenvectors and eigenvalues for calibration block b.",
        "Scores are standardized; W_j and v are squared score units. Bayes factors and posterior probabilities are dimensionless. Log likelihood is in nats.",
        "The score vector, LD and prior share variant IDs and orientation. Singular Gaussian comparisons require support compatibility; likelihood-based choice of v uses independently identified null blocks."
    ],
    "mobius_contributions": [
        "S: feature subset. v(S): same held-out scoring rule for that subset. s: orientation, higher or lower is better. d(S): inclusion–exclusion contribution. phi_j: Shapley allocation. C: cancellation fraction.",
        "d and phi inherit the scoring-rule unit; absolute and squared error have distinct units. C is dimensionless and undefined when the total absolute contribution is zero.",
        "All subsets use the same scored materials and baseline. Attributions refer to performance under the supplied models and do not uniquely identify biological interactions."
    ],
    "synteny_retention": [
        "n_10 and n_01: discordant assessed ancestral anchors. n_paired: anchors assessable on both sides. l and u: lower and upper retention indicators. d_uW: signed discordance for exchange unit u in window W.",
        "Retention contrasts and bound endpoints are proportions. T_W is dimensionless.",
        "Compare homologous ancestral anchors with explicit assembly identities. Unknown and observed absence are distinct; window randomization requires the declared exchange units."
    ],
    "bond_percolation": [
        "V: node set including isolated nodes. E_e: initial edge presence. U_e: independent retention draw. p: retention probability. C_max: largest component.",
        "Edge presence is binary; probabilities and largest component fractions are dimensionless.",
        "Draw any dependent baseline topology jointly. Conditional on the graph, edges are independently retained. A finite-network curve does not establish a critical point."
    ],
    "phase_order": [
        "theta: comparable phases with a shared origin. w: nonnegative weights. R: resultant length. psi: mean direction. omega_i: intrinsic rotation. h_it: mean neighbor sine difference. K: coupling coefficient. T_i: eligible training intervals for node i; hbar_i: mean training drive weighted by squared duration.",
        "R and h are dimensionless; increments are in radians after conversion. omega and K are in radians per time unit.",
        "Weights must have positive total. Dynamics use time-ordered unwrapped phases and prescribed neighbors; identification of K requires variation beyond intrinsic rotation."
    ],
    "attachment_comparison": [
        "A_t: eligible existing nodes at attachment t. d_jt: eligible-node degree immediately before choice. a: mixture weight on preferential attachment.",
        "Probabilities and a are dimensionless. Log score is in nats per observed choice when averaged.",
        "Requires observed order of node arrival and within-event choices. Fitting uses training events; predictive comparison uses later choices."
    ],
    "ordered_effect_filter": [
        "x_i: latent effect. y_i: observed effect. s_i: observation standard error. Delta_i: coordinate gap. q: process variance rate.",
        "Effect and SE share the phenotype effect unit. Observation variance has squared effect units; q has squared effect units per coordinate unit.",
        "Ordered-series mode assumes independent measurement errors and the declared random-walk model. Tree and joint-tree modes instead use the supplied topology, branch lengths and covariance specification."
    ],
    "sparse_operator_recovery": [
        "B,v: training-scaled measurement operator and response. u: coefficients on that scale. rho: dimensionless penalty fraction. f: training fold. g: held-out group. R: mean held-out-group RMSE.",
        "Coefficients are returned on original column scales. Predictions and held-out RMSE have the response unit. rho is dimensionless.",
        "Fit scaling and penalties within training rows. Estimate generalization on held-out rows or groups. Correlated columns can yield non-unique coefficient explanations."
    ],
    "regional_signal_contrasts": [
        "beta: original estimates on one labeled axis. H: prespecified signed window contrast operator. V: sampling covariance of those estimates. V_d: covariance of projected contrasts.",
        "For dimensionless contrast weights, d and s have effect units; V and V_d have squared effect units. Standardized input scores require their corresponding score correlation.",
        "Match covariance axes to estimate IDs and order. Marginal SEs alone do not specify off-diagonal covariance; family-level inference depends on the stated joint null."
    ],
    "external_tail_intervals": [
        "theta: candidate effect. beta-hat,s: estimate and sampling SE. m,h: externally fixed center and positive scale. w: tail spending. q: pivot quantile.",
        "theta, estimate, SE, m and h share effect units. Tail probabilities and pivot quantiles are dimensionless.",
        "Use the specified symmetric sampling pivot and prespecified external information independent of evaluated estimates. Simultaneous and per-effect coverage have different targets."
    ],
    "measurement_qc": [
        "y and y-hat: measured and externally predicted values. v_y, v_y-hat, c: variances and their covariance. s_i: SD of the difference. A_b: block maximum standardized error. B: number of calibration blocks.",
        "Observations and band endpoints share source measurement units. Variances and covariance have squared measurement units; A_b and alpha are dimensionless.",
        "The displayed envelope requires exchangeable calibration and target blocks, matching units and a frozen predictor. A flagged rare phenotype keeps its original value; a corrected copy needs independent support."
    ]
}
FORMULA_CONTEXT.update({method: owner.FORMULA_CONTEXT for method, owner in DECISION_MODULES.items()})

MODE_FORMULAS = [
    ("regional_ld_sensitivity", "exact_ld_groups",
     r"P(G\mid z)=\sum_{j\in G}p_j,\quad P(j\mid G,z)=\frac{w_j B_j}{\sum_{k\in G}w_k B_k}",
     "Pool mutually exclusive single-variant locations with identical or opposite LD columns. Compare within-group posterior and prior odds to see how much specificity the data support.",
     "G: one exact signed LD template class. p_j: unconditional single-location posterior. B_j: single-location Bayes factor. w_j: conditional location prior weight.",
     "Probabilities, ratios and normalized prior weights are dimensionless. An orientation of −1 denotes the opposite signed LD column.",
     "At most one typed signal. Equal score-effect prior scales give equal Bayes factors within an exact group. Unequal scales can produce prior-model-dependent differences.",
     ["https://doi.org/10.1111/rssb.12388","https://doi.org/10.1371/journal.pgen.1010299"],"finemap.py:_resolution_sets"),
    ("regional_ld_sensitivity", "ld_support_check",
     r"Q_{0,B}^{T}z_B=0,\qquad R_{:j}=sR_{:k}\ \Longrightarrow\ z_j=sz_k,\quad s\in\{-1,1\}",
     "A singular zero-mismatch Gaussian model requires scores to satisfy the LD support constraints. Check disconnected blocks and exact signed aliases on local scales.",
     "Q_0: numerical LD null-space basis, restricted to the rows of a connected block B. z_B: scores in that block. s: common or reversed column orientation.",
     "The residual-to-score ratio and within-class scaled deviations are dimensionless. The reported projection norm uses score units.",
     "Applies to singular LD with zero additional score variance. Positive variance models are evaluated separately; reported tolerances reflect floating-point precision.",
     ["https://doi.org/10.1371/journal.pgen.1010299"],"finemap.py:_support_conflicts"),
    ("mobius_contributions", "block_cancellation",
     r"G=\sum_{b,j}w_b|a_{bj}|,\quad M_B=\sum_j|\sum_bw_ba_{bj}|,\quad M_T=\sum_bw_b|\sum_ja_{bj}|,\quad N=\sum_{b,j}w_ba_{bj},\quad G-|N|=(G-M)+(M-|N|)",
     "For either pooling order, the triangle inequality partitions lost absolute contribution into two nonnegative parts. The two orders describe the same total loss in different ways.",
     "a_bj: within-block Shapley allocation or nonempty subset dividend. Positive block weights w_b sum to one. M is M_B when pooling blocks first or M_T when pooling terms first.",
     "G, M, N and both differences use the scoring-rule unit. Fractions divide by G; they are undefined at G=0.",
     "Scores are comparable across subsets and blocks. This is a signed decomposition of prediction scores; it does not identify antagonistic gene action.",
     ["https://doi.org/10.1287/moor.25.2.157.12225"],"contributions.py:_cancellation_by_order"),
    ("synteny_retention", "functional_pairs",
     r"p\mid n_+,n_-\sim\mathrm{Beta}(a+n_+,b+n_-),\qquad \mathrm{OR}=p/(1-p)",
     "Conditional odds favoring left-only retention of the focal anchor against its matched comparison among opposite-direction pairs.",
     "n+ and n-: numbers of informative independent matched units in either direction. a,b: fixed prior beta shapes. p: focal-left share.",
     "Odds, probabilities and beta shapes are dimensionless.",
     "Two assessed lineages at homologous ancestral anchors, prespecified functional classes, one pair per independent unit, exchangeable informative directions with a common p. Unresolved calls have worst-case completion bounds.",
     ["https://doi.org/10.32614/RJ-2010-008","https://doi.org/10.1214/ss/1009213286","https://doi.org/10.1038/s41467-026-77785-6"],
     "workstation_functional_retention.py"),
[
  "regional_ld_sensitivity",
  "fixed_covariance_certificate",
  "D=\\prod_i d_i,\\quad q=\\sum_i r_i^2/d_i,\\quad \\ell_j=\\log\\pi_j-(\\log D_j+q_j)/2",
  "Exact rational LDL elimination and outward-rounded logarithms give an enclosure of each candidate’s unnormalized log weight.",
  "d_i: positive Schur pivot. r_i: forward-substituted observation. D: determinant of S. q: yᵀS⁻¹y. π_j: fixed prior.",
  "All candidates use the same standardized dimensionless coordinates. Log weights share a common reference measure.",
  "Same labeled observed vector for all fixed zero-mean SPD Gaussian candidates; no hyperparameter search or covariance-estimation error is covered.",
  [
    "https://docs.python.org/3/library/decimal.html#decimal.Decimal.ln"
  ],
  "workstation_covariance_certificate.py:fixed_gaussian"
],
[
  "regional_ld_sensitivity",
  "fixed_covariance_spectral_series",
  "\\left|\\log\\det S - n\\log c+\\sum_{k=1}^K\\mathrm{tr}(Z^k)/k\\right|\\le n\\rho^{K+1}/[(K+1)(1-\\rho)]",
  "Bound the power-series truncation; the exact determinant also gives a positive lower spectral bound and an independent numeric bracket.",
  "u: upper Gershgorin bound. l: larger of lower Gershgorin bound and det(S)/u^(n−1). c=(u+l)/2. Z=I−S/c. ρ=(u−l)/(u+l). K: degree.",
  "Standardized dimensionless covariance; error is absolute on the natural log determinant scale.",
  "For explicit rational SPD matrices with exact trace powers. The branch does not draw probes or assert a large implicit-matrix guarantee.",
  [
    "https://doi.org/10.1137/16M1104974",
    "https://docs.python.org/3/library/decimal.html#decimal.Decimal.ln"
  ],
  "workstation_covariance_certificate.py:series_bounds"
],
[
  "regional_ld_sensitivity",
  "fixed_covariance_weight_interval",
  "a_j/(a_j+\\sum_{k\\ne j}b_k)\\le w_j\\le b_j/(b_j+\\sum_{k\\ne j}a_k)",
  "Enclose normalized model weights using monotonicity in each unnormalized mass; a zero prior remains zero.",
  "[a_j,b_j]: outward enclosure of shifted positive mass exp(ℓ_j−max U). w_j: normalized weight. U: upper log-weight endpoints.",
  "Masses and posterior weights are dimensionless. The shared shift cancels during normalization.",
  "Bounds refer to one fixed candidate set and common observed vector. Handle a single positive prior and zero priors separately.",
  [
    "https://docs.python.org/3/library/decimal.html#decimal.Decimal.exp"
  ],
  "workstation_covariance_certificate.py:run"
],
  ["external_tail_intervals","selective_interval",
   r"T=v^\top Y,\quad c=\Omega v/(v^\top\Omega v),\quad Z=Y-cT,\quad F_\theta^{[L,U]}(T)\sim U(0,1)",
   "Invert the truncated-normal pivot after conditioning on the recorded polyhedron and the orthogonal Gaussian residual.",
   "Y: observed scores. Ω: known observation covariance. v: contrast fixed in this selection event. L,U: line/constraint intersections at fixed Z.",
   "Y and its residual share the observation unit; the contrast, its SD, truncation bounds and interval share the target unit.",
   "Known Gaussian covariance; fully recorded selection rule and event-fixed target; no coverage guarantee for an estimated covariance or a hidden search.",
   ["https://doi.org/10.1214/15-AOS1371"],"workstation_selective_interval.py:run"],
  [
    "ordered_effect_filter",
    "series_innovation_fit",
    "\\ell(q)=-\\frac12\\sum_{i\\in{\\cal T},F_i>0}[\\log(2\\pi F_i)+(y_i-m_{i|i-1})^2/F_i],\\quad F_i=P_{i|i-1}+s_i^2",
    "Training-prefix Gaussian innovations likelihood for selecting a process variance rate. Missing observations do not contribute terms.",
    "T: prespecified training prefix. F_i: one-step innovation variance. P: predicted latent variance. m: one-step predicted effect.",
    "q has squared effect units per axis unit. The Gaussian log-density uses the declared observation unit.",
    "Conditional on the initial state prior and independent measurement errors. Zero-variance transitions use deterministic support checks.",
    [
      "https://doi.org/10.1115/1.3662552"
    ],
    "ordered_signal_workbench.py:ordered"
  ],
  [
    "ordered_effect_filter",
    "tree_branch",
    "\\operatorname{E}(\\Delta_c|Y)=d_c(s-a)/T,\\quad \\operatorname{Var}(\\Delta_c|Y)=d_c(U+V)/T,\\quad \\operatorname{Cov}(X_p,X_c|Y)=UV/T,\\quad T=U+d_c+V",
    "Change along a specified branch, retaining posterior dependence between its parent and child.",
    "(a,U): parent state excluding the child's subtree. (s,V): child-side Gaussian likelihood message. d_c: diffusion variance for that edge.",
    "Changes have trait units; variances and covariance have squared trait units.",
    "Independent Gaussian branch increments on the known rooted tree. Written for informative child message and positive T; exact zero-variance constraints are handled separately.",
    [
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC1762641/",
      "https://pubmed.ncbi.nlm.nih.gov/24500037/"
    ],
    "workstation_tree_signals.py:run"
  ],
  [
    "ordered_effect_filter",
    "joint_tree",
    "K_{uv}=P_0+t_{\\mathrm{shared}(u,v)}Q,\\quad V_Y=K_{SS}+R,\\quad \\operatorname{Cov}(X|Y)=K_{XX}-K_{XS}V_Y^+K_{SX}",
    "Conditional trait covariance across nodes, with missing coordinates omitted from the observation index S.",
    "P_0: root covariance. Q: evolutionary covariance per branch-length unit. R: within-tip observation-error blocks. K: latent tree covariance. +: inverse on the identifiable support.",
    "Cross-covariance between traits a and b has units U_a U_b; Q has U_a U_b per branch-length unit.",
    "Tree, root prior and Q are externally specified. Observation errors between tips are independent. A singular model requires observation compatibility with its support.",
    [
      "https://doi.org/10.1080/01621459.2020.1799812"
    ],
    "workstation_joint_tree.py:run"
  ],
  [
    "regional_ld_sensitivity",
    "template_scores",
    "T_{am}=\\frac{w_a^\\top z}{\\sqrt{w_a^\\top S_m w_a}},\\quad p_{am}=2\\Phi(-|T_{am}|),\\quad p_a^*=\\max_m p_{am}",
    "A prespecified regional direction is tested under every stated reference scenario; the reported worst-case P value covers that set of scenarios.",
    "w_a: direction fixed independently of scanned scores. S_m: score null covariance in scenario m. z: allele-aligned score vector.",
    "T is standardized; marginal and worst-case P values are dimensionless.",
    "For conservative interpretation, at least one prespecified scenario must supply a valid Gaussian null reference, with identifiable positive projected variance. Scanned directions cannot be interpreted as prespecified.",
    [
      "https://doi.org/10.1038/ng.2852"
    ],
    "docs/workstation_regional_templates.zh-CN.md"
  ],
  [
    "regional_ld_sensitivity",
    "joint_template",
    "u=Wz,\\quad V_m=WS_mW^\\top,\\quad Q_m=u^\\top V_m^+u\\sim\\chi^2_{\\operatorname{rank}V_m}\\quad\\text{under }WE(z)=0",
    "Joint test of fixed template directions in their identifiable subspace; rank determines the reference degrees of freedom separately for each reference scenario.",
    "W: matrix of template directions. V_m: projected covariance. +: Moore–Penrose inverse on supported directions.",
    "Q and degrees of freedom are dimensionless.",
    "The score must lie on the model support. A numerically unresolved rank cannot supply an oracle degree of freedom. Weights and tested family are fixed before observing the scores.",
    [
      "https://doi.org/10.1093/biomet/56.1.215"
    ],
    "docs/workstation_regional_templates.zh-CN.md"
  ],
  [
    "regional_signal_contrasts",
    "window_family",
    "p_k=2\\Phi(-|d_k|/s_k),\\quad p^{H}_{(i)}=\\min[1,\\max_{j\\le i}(K-j+1)p_{(j)}]",
    "Two-sided Gaussian tests with Holm adjustment over all prespecified measurement windows.",
    "d_k: measured contrast. s_k: its sampling standard error. K: size of the submitted window family. (j): ordered P value.",
    "d_k and s_k have the same effect unit; P values are dimensionless.",
    "Valid marginal Gaussian tests and prespecified windows; a missing or zero-variance window stays in the multiplicity family. Conditional smoothing SDs are ineligible.",
    [
      "https://www.jstor.org/stable/4615733"
    ],
    "workstation_window_evidence.py:family"
  ]
]

MODE_FORMULAS.append((
    "measurement_qc", "paired_projection_review",
    r"d_i=(\|z_i-r_i\|^2-\|z_i-m_i\|^2)/2,\quad W=\sum_i1_{\{d_i>0\}},\quad p=\Pr\{\mathrm{Binomial}(N,1/2)\ge W\},\quad m\ \mathrm{if}\ p_{\rm Holm}\le0.05,\ \bar d>s_d/\sqrt n",
    "Paired reduction in mean squared error over the two frozen principal axes. Recommend a masked projection only with a positive group gain above one standard error and a Holm-adjusted one-sided sign test.",
    "z, r, m: reference, raw and masked coordinates. n: calibration materials in the group. N: non-tied differences. W: positive differences. s_d: sample standard deviation, defined for n ≥ 2.",
    "Each gain and its standard error are squared reference eigenvector-coordinate units. Sign probabilities and adjusted P values are dimensionless.",
    "Use independently held-out paired samples and prespecified groups on the same axes. Keep raw coordinates for unregistered or unsupported target groups. This is a prespecified selection rule; it gives no distribution-free guarantee on future MSE.",
    ["https://www.jstor.org/stable/4615733"],"paired_projection_review.py:review"))

from workstation_binary_phylogeny import MODE_FORMULAS as BINARY_TREE_FORMULAS
MODE_FORMULAS.extend(BINARY_TREE_FORMULAS)
from workstation_qc_contrast import REPEAT_CONTRAST_FORMULA
MODE_FORMULAS.append(REPEAT_CONTRAST_FORMULA)
from workstation_prediction_loss import FORMULA as FROZEN_PREDICTION_LOSS_FORMULA
MODE_FORMULAS.append(FROZEN_PREDICTION_LOSS_FORMULA)

from workstation_member_effects import FORMULA as MEMBER_COVARIANCE_FORMULA, QR_FORMULA
MODE_FORMULAS.extend((MEMBER_COVARIANCE_FORMULA, QR_FORMULA))

from workstation_og_prior import CONTEXT as _OG_CONTEXT
FORMULA_CONTEXT['orthogroup_prior_refit']=_OG_CONTEXT
import workstation_variance_association, workstation_population_bias, workstation_allelic_balance, workstation_drift_diagnostics, workstation_background_likelihood, workstation_effect_relevance, workstation_repeatability, workstation_count_shape, workstation_normalization_review, workstation_variance_forecast, workstation_trait_projection, workstation_quantitative_table, workstation_reference_filter
VARIANCE_MODULES={m.METHOD:m for m in (workstation_variance_association,workstation_population_bias,workstation_allelic_balance,workstation_drift_diagnostics,workstation_background_likelihood,workstation_effect_relevance,workstation_repeatability,workstation_count_shape,workstation_normalization_review,workstation_variance_forecast,workstation_trait_projection,workstation_quantitative_table,workstation_reference_filter)}
LINKS.update({
    'variance_repeatability':['variance_association','normalization_review','measurement_qc','effect_relevance'],
    'count_shape_diagnostics':['variance_association','background_likelihood'],
    'variance_forecast_review':['normalization_review','variance_repeatability','count_shape_diagnostics'],
    'normalization_review':['variance_forecast_review','recursive_model_review','variance_association','variance_repeatability','population_bias'],
})
LINKS['reference_noise_filter']=['background_likelihood','measurement_qc','normalization_review','variance_repeatability','ordered_effect_filter','quantitative_table_scan']
LINKS.setdefault('background_likelihood',[]).append('reference_noise_filter')
LINKS['quantitative_table_scan']=['variance_association','normalization_review','variance_repeatability','recursive_model_review','reference_noise_filter']
LINKS['variance_association'].append('quantitative_table_scan')
LINKS['trait_projection_review']=['variance_association','normalization_review','variance_repeatability']
LINKS['variance_association'].append('trait_projection_review')
LINKS['variance_association'].extend(['variance_repeatability','count_shape_diagnostics','normalization_review','variance_forecast_review'])
FORMULA_CONTEXT.update({key:module.CONTEXT for key,module in VARIANCE_MODULES.items()})

# Current counterparts to selected historical formula cards. A link describes
# a compatible calculation and leaves the archived equation and its status intact.
CARD_CONNECTIONS = {'M03': (['pair_identifiability', 'conditional_joint'],
         '用共同测到的材料检查两列携带模式能否区分，再拟合条件效应。',
         'Check separability on the same observed materials before estimating conditional effects.'),
 'M05': (['orthogroup_prior_refit'],
         '按同源组留出携带模式后，可在其余模式中重新学习先验，再比较效应变化。',
         'Hold out carrier patterns by orthogroup and refit the prior on the remaining patterns.'),
 'M11': (['bayesian_joint'],
         '高斯联合收缩入口支持指定惩罚或有限先验。历史 BayesC 另有混合分布假设。',
         'Joint Gaussian shrinkage accepts a declared penalty or finite prior. Historical BayesC specifies a different '
         'mixture.'),
 'M23': (['regulatory_network'],
         '可估计条件关联网络。边的方向仍需另外的观测设计。',
         'Estimate a conditional association network. Directional interpretation needs additional study design.'),
 'M25': (['generalized_kinship', 'ordinal_association'],
         '可按表型选择二元、有序或计数模型，并区分链接尺度与响应尺度。',
         'Choose a binary, ordinal or count likelihood and distinguish the link and response scales.'),
 'M27': (['pipeline_validation', 'calibrated_prediction'],
         '可按材料或群体留出评价预测，并用独立校准集估计区间。原卡的 PSIS-LOO 另需逐观测似然。',
         'Evaluate held-out predictions and use an independent calibration set for intervals. PSIS-LOO requires '
         'pointwise likelihoods.'),
 'H09': (['matched_filter', 'ordered_effect_filter'],
         '模板匹配需要模板和噪声结构。有实际顺序的观测还可检查一步预测残差。',
         'Template matching uses a declared template and noise model. Ordered observations additionally support '
         'innovation checks.'),
 'H11': (['robust_loss', 'calibrated_prediction'],
         '可在留出材料上比较稳健损失，并对指定预测目标检验覆盖。结局的取值范围需按实际测量声明。',
         'Compare robust losses on held-out materials and evaluate intervals for the stated prediction target. Specify '
         'measured outcome bounds.'),
 'H13': (['hypothesis_family', 'variant_set'],
         '可从位点集检验取得 P 值，按事先确定的检验家族汇总。极小的概率可传递为自然对数。',
         'Test a variant set and combine P values in a prespecified family. Very small tails can be passed as natural '
         'logarithms.'),
 'B06': (['multitrait_set'],
         '可拟合共享零模型下的多性状集合检验。历史 ExactOG 模型还要求指定的遗传和残差协方差结构。',
         'Test multivariate sets under a shared null. The historical ExactOG model additionally specifies genetic and '
         'residual covariance structures.'),
 'B07': (['multitrait_set', 'mobius_contributions'],
         '成员删除量与基于组合评分的贡献分解使用不同输入，各自保留评分尺度。',
         'Member-deletion diagnostics and contribution decompositions based on coalition scores have distinct inputs '
         'and scales.'),
 'B09': (['bayesian_sparse', 'regional_ld_sensitivity'],
         '个体基因型可运行原生 SuSiE，给出纳入概率与可信集。只有汇总数据时，另查区域模型对 LD 的敏感性。',
         'Individual genotypes support native SuSiE with inclusion probabilities and credible sets. Summary data '
         'support a separate regional LD sensitivity analysis.'),
 'B10': (['sparse_calibration'],
         '可用已知真值检验模拟覆盖率。请分别核对可信集覆盖、组内归属与效应区间覆盖。',
         'Known-truth simulations can evaluate coverage. Credible-set coverage, within-group assignment and '
         'effect-interval coverage are distinct targets.'),
 'B12': (['mobius_contributions', 'pair_identifiability'],
         '有预先规定的完整组合评分时可分解正负贡献，并检查携带模式能否分开。',
         'Decompose signed contributions from complete prespecified coalition scores and check carrier-pattern '
         'identifiability.')}


def catalog(base):
    from workstation_signal_locale import localize
    out=copy.deepcopy(base); registered={a['id']:a for a in out['methods']}
    for k,item in methods().items():
        if k in registered:raise RuntimeError('Method already exists: '+k)
        ex=item['example'];loc={l:localize(k,l) for l in ('zh-Hans','zh-Hant','en','fr','es','eu-BI','ca')}
        row={key:value for key,value in item.items() if key in ('title_zh','title_en','question','question_en','scope','inputs','references')}
        # Include each distinct owner-supplied equation in its declared order.
        equations=list(dict.fromkeys([item['formula'],*item.get('formulae',[])]))
        row.update(id=k,callable=True,status='executable',route='method-library',workstation_signal=True,
                   config_template=ex.get('config',{}),i18n=loc,outputs=['summary','tables'],implementation='workstation',
                   formulas=[dict(id=f'{k}.{j}',latex=eq,meaning=item['scope'],symbols=FORMULA_CONTEXT[k][0],
                                  units=FORMULA_CONTEXT[k][1],assumptions=[FORMULA_CONTEXT[k][2]],
                                  reference_urls=[v['url'] for v in item['references']])
                             for j,eq in enumerate(equations,1)],
                   optional_inputs=copy.deepcopy(item.get('optional_inputs',[])),
                   continuation_semantics='Related methods are navigation links. Each run requires the target method input contract.',
                   related_executable_methods=LINKS.get(k,[]),evidence={'scope':'Workstation calculation; see method-specific assumptions and input requirements.'})
        for method, key, latex, meaning, symbols, units, assumptions, refs, source in MODE_FORMULAS:
            if method==k:
                row['formulas'].append(dict(id=f'{k}.{key}',mode=key,latex=latex,meaning=meaning,
                    symbols=symbols,units=units,assumptions=[assumptions],reference_urls=refs,definition_source=source,
                    source_anchors=[source] if ".py:" in source else []))
        out['methods'].append(row)
    for k,others in LINKS.items():
        for other in others:
            if other in registered:
                x=registered[other].setdefault('related_executable_methods',[])
                if k not in x:x.append(k)
    for card in out.get('formula_card_crosswalk', []):
        connection = CARD_CONNECTIONS.get(card['card_id'])
        if connection:
            ids, zh, en = connection
            card['method_ids'] = list(dict.fromkeys([*card['method_ids'], *ids]))
            card['calculation_ids'] = ids.copy()
            card['scope'], card['scope_en'] = zh, en
    out['coverage_counts'].update(methods=len(out['methods']),callable=sum(bool(a.get('callable')) for a in out['methods']))
    from workstation_formula_zh import attach_formula_translations
    attach_formula_translations(out['methods'])
    out['workstation_extension_version']='2026.11.18.2'
    return out

def example(k):
    value=copy.deepcopy(methods()[k]['example'])
    return dict(method_id=k,payload=value['payload'],config=value.get('config',{}),synthetic=True)

def data_bytes(v):
    return json.dumps(v,ensure_ascii=False,sort_keys=True,allow_nan=False,separators=(',',':')).encode()

def _reference_handoff(req):
    """Validate an attached material/readout map before recording the upstream measurement."""
    import re
    parent=req['reference_handoff']
    keys={'method','field','filter','unit','input_sha256','config_sha256','synthetic','run_id','mapping'}
    if req.get('method_id')!='variance_association' or not isinstance(parent,dict) or set(parent)!=keys:
        raise ValueError('A reference handoff requires a variance scan and the exported source fields.')
    if (parent['method']!='reference_noise_filter' or parent['field'] not in ('raw_signal','net_signal')
            or parent['filter'] not in ('raw','fixed','ols','lcmv') or parent['unit']!=req['payload'].get('unit')
            or type(parent['synthetic'])!=bool or (parent['synthetic'] and req.get('synthetic') is not True)):
        raise ValueError('The measurement field, units or simulation status disagree with its source.')
    if not all(isinstance(parent[k],str) and re.fullmatch('[a-f0-9]{64}',parent[k]) for k in ('input_sha256','config_sha256')):
        raise ValueError('Missing source input or settings fingerprint.')
    run=parent['run_id']
    if run is not None and (not isinstance(run,str) or not run.strip() or len(run)>256):
        raise ValueError('Invalid upstream run identifier.')
    rows=req['payload'].get('samples')
    mapping=parent['mapping']
    if not isinstance(rows,list) or not isinstance(mapping,list) or len(rows)!=len(mapping):
        raise ValueError('One material and measurement identifier is required per phenotype.')
    groups={};seen=set()
    for row,entry in zip(rows,mapping):
        if not isinstance(entry,list) or len(entry)!=3 or not all(isinstance(v,str) and v and v==v.strip() for v in entry):
            raise ValueError('Invalid material or reading identifier in reference handoff.')
        ident,material,reading=entry
        if not isinstance(row,dict) or row.get('id')!=ident or not row.get('cluster') or reading in seen or groups.setdefault(material,row['cluster'])!=row['cluster']:
            raise ValueError('The material, cluster and measurement identities must correspond.')
        seen.add(reading)
    for marker in req['payload'].get('markers',[]):
        calls=marker.get('genotypes') if isinstance(marker,dict) else None
        if not isinstance(calls,list) or len(calls)!=len(mapping):
            raise ValueError('Every phenotype measurement needs a matched genotype entry.')
        call_by_material={}
        for (_,material,_),call in zip(mapping,calls):
            if material in call_by_material and call_by_material[material]!=call:
                raise ValueError('Repeated readings of one material must use the same genotype call.')
            call_by_material[material]=call


def prepare(req):
    if not isinstance(req,dict) or set(req)-{'method_id','config','payload','synthetic','name','reference_handoff'}:
        raise ValueError('Use the template for this method; supply the input data explicitly.')
    if req.get('method_id') not in methods() or not isinstance(req.get('config',{}),dict) or not isinstance(req.get('payload'),dict):
        raise ValueError('Choose a method and supply payload and config objects.')
    if 'synthetic' in req and type(req['synthetic'])!=bool:raise ValueError('synthetic must be boolean')
    if 'reference_handoff' in req:_reference_handoff(req)
    if len(data_bytes(req))>8*1024**2:raise ValueError('Regional method request limit: 8 MiB. Select a region or a series.')
    return copy.deepcopy(req)

_MEASUREMENT_TABLES=('reference_blocks','target_blocks','target_measurements','independent_repeat_assessment','shared_calibration_factors','paired_calibration_contrast','verified_copy',
                     'haplotype_reference_envelope','haplotype_phenotype_audit','metadata_audit','derived_metadata',
                     'prediction_loss_components','paired_prediction_errors','material_prediction_loss',
                     'projection_groups','derived_projection_coordinates')

def _measurement_table_exports(dest,tables,cfg):
    return _typed_table_exports(dest,tables,cfg,_MEASUREMENT_TABLES,'measurement_tables')


def _typed_table_exports(dest,tables,cfg,table_names,directory):
    """Write the caller's fixed set of tables from an analysis-owned work directory."""
    import csv,re,unicodedata
    from historical_methods import _spreadsheet_cell
    numeric_text=re.compile(r'[+-]?(?:\d+/\d+|(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?)',re.ASCII)
    numeric_cols={'observed_raw','prediction_raw','candidate_lower','candidate_upper','original','verified_copy_value','observed','repeat_value','repeat_lower','repeat_upper','change_delta_se','offset','gain','offset_variance','gain_variance','offset_gain_covariance','jacobian_raw','jacobian_offset','jacobian_gain','raw_variance_component','shared_variance_component'}
    def cell(column,value):
        if isinstance(value,str):
            projection_value = (name=='original_traits' and column=='value') or (name=='projection_scores' and re.fullmatch(r'(?:pca|rbf_kpca)_[1-9][0-9]*',column))
            if (projection_value or column.endswith('_exact') or column in numeric_cols or (name=='bounded_variance_contrasts' and column in {'variance_a','variance_b','difference','ci_lower','ci_upper','margin'})) and numeric_text.fullmatch(value):
                return value
            # Spreadsheet applications can trim controls or normalize full-width formula prefixes.
            visible=unicodedata.normalize('NFKC',value).lstrip().lstrip('\ufeff').lstrip()
            if visible.startswith(('=','+','-','@')) or value.startswith(('\t','\r','\n')):
                return "'"+value
        return _spreadsheet_cell(value)
    if directory=='reference_filter_tables':
        numeric_cols.update(('truth','raw_signal','net_signal','estimated_background','raw_minus_net','display_asinh',
                             'coefficient','selection_mse','selection_rmse','guard_relative_rmse','threshold','score',
                             'rank_p','rank_q_BY','estimate','ci95_low','ci95_high','standard_error',
                             'bias','mean_error','rmse','mae','response','unit_gain'))
    if directory=='measurement_tables':
        numeric_cols.update(('PC1','PC2','mean_squared_error_gain','standard_error','one_sided_sign_p','holm_p'))
    if directory=='contribution_tables':
        numeric_cols.update(('shapley','shapley_display','input_score','dividend','dividend_display',
                             'between_block_variance','positive_mass','negative_mass','gross','net','cancellation'))
    if directory=='binary_tree_tables':
        numeric_cols.update(('gain_rate','loss_rate','root_p1','log_likelihood','p00','p01','p10','p11','p_state0','p_state1','length','time_state0','time_state1','expected_gains','expected_losses'))
    root=Path(dest)/directory
    files={}
    for name in table_names:
        if name=='derived_projection_coordinates' and cfg.get('apply') is not True:continue
        rows=tables.get(name)
        if not rows:continue
        if name=='derived_metadata' and cfg.get('action')!='correct_copy':continue
        if name=='verified_copy' and cfg.get('update_policy')!='verified_copy':continue
        if not files:root.mkdir()  # production jobs own a fresh destination; never mix two runs
        columns=list(dict.fromkeys(k for row in rows for k in row))
        file=root/(name+'.tsv')
        with file.open('x',encoding='utf-8',newline='') as f:
            writer=csv.writer(f,delimiter='\t',lineterminator='\r\n')
            writer.writerow([cell('',k) for k in columns])
            writer.writerows([cell(k,row.get(k)) for k in columns] for row in rows)
        files[name]=directory+'/'+file.name
    return files

def execute(dest,request):
    req=prepare(request);k=req['method_id'];cfg=req.get('config',{});data=req['payload']
    if k=='reference_noise_filter' and 'table' in data:
        from workstation_reference_input import from_table
        data=from_table(data)
    ans=methods()[k]['run'](data,cfg)
    output_status=ans.get('execution_status',ans.get('status','complete'))
    # An incompatible scenario leaves useful diagnostics but is not a successful fit.
    state='complete' if output_status=='complete' else 'partial'
    origin={'method_id':k,'input_sha256':hashlib.sha256(data_bytes(data)).hexdigest(),
            'config_sha256':hashlib.sha256(data_bytes(cfg)).hexdigest(),'workstation_extension_version':'2026.11.18.2',
            'synthetic':bool(req.get('synthetic') or data_bytes(data)==data_bytes(example(k)['payload']))}
    if 'reference_handoff' in req:
        origin['reference_handoff']=req['reference_handoff']
    if data is not req['payload']:
        origin['submitted_input_sha256']=hashlib.sha256(data_bytes(req['payload'])).hexdigest()
    ans.update(method_id=k,execution_status=state,source_provenance=origin,provenance=origin)
    from workstation_result_formulas import attach
    attach(ans, k, data, cfg, methods()[k])
    # JSON must remain portable, incl. non-finite diagnostics represented as status/null.
    data_bytes(ans)
    if k=='recursive_model_review':
        if 'plan' in ans:
            frozen=ans['plan']; plan=frozen['content']
            labels=list(dict.fromkeys([plan['baseline'],plan['selected']]))
            entries=[dict(row,losses=dict.fromkeys(labels)) for row in data['confirmation_design']]
            next_config={**cfg,'mode':'evaluate'}
            if cfg.get('input_format')=='predictions':
                entries=[dict(row,observed=None,predictions=dict.fromkeys(labels)) for row in data['confirmation_design']]
            confirmation=dict(method_id=k,synthetic=origin['synthetic'],config=next_config,payload={'plan':frozen,'rows':entries})
            (Path(dest)/'confirmation_request.json').write_bytes(data_bytes(confirmation))
        else:
            (Path(dest)/'next_round_receipt.json').write_bytes(data_bytes(ans['receipt']))
    if k in ('normalization_review','variance_forecast_review'):
        if 'forecast_record' in ans:
            record=ans['forecast_record']
            saved=record['content']
            roster=saved['forecasts'] if k=='normalization_review' else saved['design']
            columns=('y1','y2') if saved.get('target')=='paired_difference' else ('y',)
            form={'method_id':k,'synthetic':origin['synthetic'],'config':{'mode':'evaluate'},'payload':{'forecast_record':record,
                  'outcomes':[dict(id=r['id'],**dict.fromkeys(columns)) for r in roster]}}
            (Path(dest)/'confirmation_request.json').write_bytes(data_bytes(form))
        elif 'receipt' in ans:
            (Path(dest)/'next_round_receipt.json').write_bytes(data_bytes(ans['receipt']))
    if k=='orthogroup_prior_refit':
        ans['table_exports']=_typed_table_exports(dest,ans['tables'],cfg,('candidate_membership','posterior_effects','candidate_lists','sensitivity_by_family','variance_candidates','member_effects'),'orthogroup_tables')
    elif k=='recursive_model_review':
        ans['table_exports']=_typed_table_exports(dest,ans.get('tables',{}),cfg,tuple(ans.get('tables',{})),'review_tables')
    elif k=='measurement_qc':
        ans['table_exports']=_measurement_table_exports(dest,ans.get('tables',{}),cfg)
    elif k=='mobius_contributions':
        ans['table_exports']=_typed_table_exports(dest,ans['tables'],cfg,
            ('group_attribution','subset_terms','cancellation','block_group_attribution','block_cancellation'),'contribution_tables')
    elif k=='reference_noise_filter':
        ans['table_exports']=_typed_table_exports(dest,ans.get('tables',{}),cfg,tuple(ans.get('tables',{})),'reference_filter_tables')
    elif k in DECISION_MODULES:
        ans['table_exports']=_typed_table_exports(dest,ans['tables'],cfg,tuple(ans['tables']),'decision_tables')
    elif k in VARIANCE_MODULES:
        ans['table_exports']=_typed_table_exports(dest,ans.get('tables',{}),cfg,tuple(ans.get('tables',{})),'variance_tables')
    elif k=='ordered_effect_filter' and cfg.get('mode')=='phylogenetic_binary_ctmc':
        ans['table_exports']=_typed_table_exports(dest,ans.get('tables',{}),cfg,
            ('binary_tree_nodes','binary_tree_branches','binary_tree_scenarios'),'binary_tree_tables')
    for key,obj in [('request',req),('source_provenance',origin)]:
        (Path(dest)/(key+'.json')).write_bytes(data_bytes(obj))
    from workstation_results_guide import write as write_guide
    write_guide(dest, ans)
    return ans

def decode_editor(body):
    from decimal import Decimal
    from numeric_json import loads
    text=body.get('text')
    if set(body)!={'text','method_id'} or not isinstance(text,str) or len(text.encode('utf8'))>8*1024**2:raise ValueError('Expected regional request text up to 8 MiB.')
    req=loads(text.lstrip('\ufeff'))
    # The JS editor must return the same numbers. Require quoted decimals or
    # ratios when unquoted input would lose digits in a browser round trip.
    def checkfloat(token):
        if Decimal(token)!=Decimal(str(float(token))):raise ValueError('Quote precision-sensitive decimals or integer ratios in the affected field: '+token[:40])
    def checkint(token):
        if abs(int(token))>2**53-1:raise ValueError('Quote large identifiers or exact integers before browser import.')
    json.loads(text.lstrip('\ufeff'),parse_float=checkfloat,parse_int=checkint)
    if not isinstance(req,dict) or req.get('method_id')!=body['method_id']:raise ValueError('This request belongs to a different method.')
    return prepare(req)

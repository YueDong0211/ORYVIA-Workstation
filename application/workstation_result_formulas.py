"""Trace equations to the branch that produced a workstation result."""
from functools import lru_cache
from copy import deepcopy


@lru_cache(maxsize=1)
def _declarations():
    from workstation_signal_methods import catalog
    cards = catalog({"methods": [], "coverage_counts": {}})["methods"]
    return {card["id"]: {"formulas": card["formulas"], "references": card["references"],
                         "method_titles": {tag: text["title"] for tag, text in card["i18n"].items()}} for card in cards}


def attach(result, method, payload, config, owner):
    """Reference material and equations actually used have separate provenance."""
    declared = _declarations()[method]
    by_mode = {row["mode"]: row for row in declared["formulas"] if "mode" in row}
    references = [r["url"] for r in declared["references"]]
    equations = []
    summary = result.get("summary", {})
    tables = result.get("tables", {})
    mode = config.get("mode") or payload.get("mode") or summary.get("mode") or "default"
    source = owner["run"].__module__ + ".py:" + owner["run"].__name__

    def add(key, latex, meaning, source_code, urls=()):
        equations.append(dict(id=method + "." + key, latex=latex, meaning=meaning,
                              definition_source=source_code, reference_urls=list(urls)))

    def card(key):
        equations.append(deepcopy(by_mode[key]))

    def fixed_part(key, indices, meaning, source_code, urls):
        # These catalogue entries use comma + LaTeX quad between component equations.
        parts = owner["formula"].split(r",\quad ")
        add(key, r",\quad ".join(parts[i] for i in indices), meaning, source_code, urls)

    if method in {"reference_noise_filter","quantitative_table_scan","variance_association","population_bias","paired_allelic_balance","ancestral_variance","background_likelihood","effect_relevance","variance_repeatability","normalization_review","count_shape_diagnostics","variance_forecast_review","trait_projection_review"}:
        expressions=[owner["formula"],*owner.get("formulae",[])]
        indices=[]
        if method in {"quantitative_table_scan","variance_association"}:
            counts=config.get('trait_type')=='count'
            if summary.get('tested',0):
                indices=[4,5,1,3] if counts else [0,1,3]
            if summary.get('mean_tested',0):
                indices=list(dict.fromkeys([*indices,4 if counts else 11,1,3]))
            elif tables.get('common_mean_contrasts'):
                indices.append(11)
            if any(r.get('standard_error') is not None for r in tables.get('common_mean_contrasts',[])):
                indices.append(12)
            if indices and config.get("scale","raw")!="raw":indices.append(2)
            if config.get('scale')=='quantile_power' and summary.get('scale_fit',{}).get('quantile_scale_review',{}).get('scores'):indices.append(6)
            if any(r.get('both_scales_p') is not None for r in tables.get('variance_association',[])):indices.append(7)
            if any(r.get('status')=='estimated' for r in tables.get('bounded_variance_contrasts',[])):
                indices.extend([8,9,10])
        elif method in {'trait_projection_review','reference_noise_filter'}:
            indices=result.get('applied_formula_indices',[])
        elif method=="normalization_review":
            if mode=="evaluate":
                indices=[0,4]
            else:
                indices=[0]+([1] if payload.get('support')=='positive_ratio' and 'log_smear' not in summary.get('excluded_candidates',{}) else [])+([2] if payload.get('support')!='interval' else [])+[3]
                if tables.get('log_predictor_references'):
                    indices.append(5)
                if (summary.get('group_harm_source')=='development_baseline_mse'
                        and summary['group_harm_origin_round']==result['forecast_record']['content']['review_plan']['content']['round']):
                    indices.append(6)
        elif method in ("variance_repeatability","count_shape_diagnostics","variance_forecast_review"):
            indices=result.get('applied_formula_indices',[])
        elif method=="effect_relevance":
            indices=[0,1] if summary.get("threshold") is not None else [0]
            if tables.get('posterior_regions'):indices.append(2)
            if tables.get('action_losses'):indices.append(3)
            if tables.get('replication'):indices.append(4)
        elif method=="background_likelihood":
            indices=([3,4]+([5] if summary.get('mixture_bounds') else [])) if summary.get("mode")=="blank_composition" else ([0,1,2] if summary.get("estimated") else [])
        elif method=="ancestral_variance":
            indices=[3,4,5] if mode=="joint_path" else [0,1,2]
        elif method=="paired_allelic_balance" and summary.get("included",0):
            indices=[0,1,2]
        elif method=="population_bias" and tables.get("stratum_means"):
            indices=list(range(len(expressions)))
        if method=="population_bias" and tables.get("distribution_transport"):
            add("distribution_distance",r"W_2^2=(\mu_1-\mu_0)^2+(\sigma_1-\sigma_0)^2+2(\sigma_0\sigma_1-{\rm Cov}(Q_0,Q_1))","Quantile transport at the declared categorical stratum composition.","workstation_population_bias.py",["https://arxiv.org/abs/1110.2295"])
        if "practical_relevance" in summary and tables.get("effect_intervals"):
            from workstation_effect_relevance import FORMULAS as relevance_formula, REFERENCES as relevance_refs
            for j in [0,1]+([2] if tables.get('posterior_regions') else [])+([3] if tables.get('action_losses') else []):
                add("relevance_"+str(j+1),relevance_formula[j],"Practical margin in the submitted effect unit.","workstation_effect_relevance.py",[v['url'] for v in relevance_refs])
        for j in indices:
            if method=='variance_repeatability' and j>=10:
                add("equation_"+str(j+1),expressions[j],"Each planned reading receives equal weight within a material. Observed variation between materials and signed noise adjustments use squared output units.","workstation_binomial_replicates.py:run",[])
            elif method=='variance_association' and j in (8,9,10):
                add("equation_"+str(j+1),expressions[j],"Raw marginal variance difference with prespecified hard bounds. K counts all intended marker, population and ordered genotype contrasts.","workstation_bounded_variance.py:contrasts",["https://doi.org/10.1080/01621459.1963.10500830"])
            else:
                add("equation_"+str(j+1),expressions[j],owner["scope"],source,references)
    elif method == "recursive_model_review":
        if config.get("input_format")=="predictions":
            metric=config["metric"]
            latex=r"L_{ic}=|y_i-\hat y_{ic}|" if metric=="absolute" else r"L_{ic}=(y_i-\hat y_{ic})^2"
            meaning="Paired error on the original outcome scale." if metric=="absolute" else "Paired squared error, in squared outcome units."
            if metric=="brier":meaning="Binary event probability scored against a 0/1 observation on a dimensionless scale."
            add("observed_"+metric,latex,meaning,"workstation_prediction_losses.py:convert")
        indices=[0,1] if summary.get("mode")=="freeze" else [0,2]
        equations.extend(deepcopy(declared["formulas"][i]) for i in indices)
    elif method == "grouped_decision_tree":
        add("split_and_predict", owner["formula"], "Fit row-weighted least-squares nodes; for binary data the leaf mean is the event proportion.", "workstation_grouped_tree.py:_fit", references[:1])
        add("group_validation", owner["formulae"][0], "Equal-group prediction loss; depth selection only uses the inner folds.", "workstation_grouped_tree.py:_group_mse", references[1:])
    elif method == "stratified_sample_allocation":
        add("planning_variance", owner["formula"], "Fixed-size stratified SRS variance with the finite-population correction.", "workstation_sample_allocation.py:_variance_terms", references)
        add("integer_priority", owner["formulae"][0], "Exact priority compares remaining one-unit gains under the bounds.", "workstation_sample_allocation.py:_allocate", references[:1])
    elif method == "contrast_support_plan":
        add("estimability", owner["formula"], "Check the exact row space and certify the target with row weights or a null direction.", source, references)
        add("minimum_cost", owner["formulae"][0], "Search every declared subset; report the minimum separately from the budget and the greedy comparator.", "workstation_contrast_plan.py:_plans")
    elif method == "mobius_contributions":
        mode = result["details"]["scoring_mode"]
        add("score_decomposition", owner["formula"], "Baseline-oriented subset dividends, Shapley allocations and signed cancellation; cancellation is undefined at zero absolute mass.", "contributions.py:run", references)
        if mode == "matched_predictions":
            power = {"squared_error": "2", "absolute_error": "1"}[payload["loss"]]
            add("matched_" + payload["loss"], r"v_b(S)=n_b^{-1}\sum_{i\in b}|y_i-\hat y_{i,S}|^{" + power + "}", "Mean held-out loss for the same observations and subset; b is the whole evaluation set in an unblocked run.", "contributions.py:from_predictions")
        if "block_cancellation" in tables:
            card("block_cancellation")
    elif method == "phase_order":
        if "rows" in tables:
            mode = "circular_order"
            fixed_part("circular_order", [0], "Weighted unit-vector resultant over observed phases. Mean direction is undefined for a numerically zero resultant.", "network_evolution.py:_phase", references[:1])
        elif "node_rates" in tables:
            mode = "coupling"
            fixed_part("neighbor_drive", [2], "Mean sine difference at each training interval start over prescribed neighbours.", "network_evolution.py:_phase_coupling", references)
            if summary["identifiable"]:
                fixed_part("fitted_coupling", [1], "Least-squares increment model with a shared coupling and node-specific drifts.", "network_evolution.py:_phase_coupling", references)
                if summary["heldout_scored"]:
                    add("heldout_increment", owner["formulae"][0], "Coupling-model contrast with the drift-only prediction at a held-out interval.", "network_evolution.py:_phase_coupling", references)
    elif method == "bond_percolation" and "curve" in tables:
        add("edge_thinning", owner["formula"], "Largest-component fraction averaged over the simulated thinned graphs.", "network_evolution.py:_percolation", references)
    elif method == "attachment_comparison" and "attachment_rules" in tables:
        fixed_part("attachment_rule", [0], "Score the uniform and degree-proportional endpoints on the observed risk sets. A zero degree sum is handled by the reported zero-risk rule.", "network_evolution.py:_attachment", references[:1])
        if summary.get("degree_weight_mle") is not None:
            fixed_part("mixture_mle", [1], "Estimate the mixture weight on the training prefix.", "network_evolution.py:_attachment", references[1:])
    elif method == "synteny_retention":
        if "blocks" in tables:
            fixed_part("paired_retention", [0, 1], "Paired anchor contrast and full-panel bounds; paired contrast requires at least one assessed pair.", "network_evolution.py:_retention", references[:2])
        if "retention_windows" in tables:
            fixed_part("window_scan", [2, 3], "Window sign-flip statistic for paired discordant anchors; zero discordance is handled explicitly.", "network_evolution.py:_retention", references[2:])
        if any(row.get("evidence_status") in ("informed", "prior_only") for row in tables.get("functional_retention_effect", [])):
            card("functional_pairs")
    elif method == "ordered_effect_filter":
        if "trajectory" in tables:
            add("state_space", owner["formula"], "Random-walk state propagation and Gaussian observation model along the supplied coordinate.", source, references[:1])
            if "training_likelihood" in tables:
                card("series_innovation_fit")
        elif mode in {"phylogenetic_signal", "phylogenetic_joint"}:
            card({"phylogenetic_signal": "tree_branch", "phylogenetic_joint": "joint_tree"}[mode])
        elif mode == "phylogenetic_binary_ctmc" and tables.get("binary_tree_scenarios"):
            card("binary_ctmc")
            card("binary_pruning")
            if tables.get("binary_tree_branches"):
                card("binary_edge_posterior")
                card("binary_markov_rewards")
            if any("epoch_change" in s for s in payload.get("scenarios", [])):
                card("binary_epoch")
    elif method == "sparse_operator_recovery":
        mode = summary.get("lambda_selection", mode)
        if "coefficients" in tables or mode == "blocked_cv":
            fixed_part("penalized_fit", [0, 1], "Training-scaled L1-penalized least squares and the penalty fraction. See reported convergence and KKT residual.", source, references[:2])
        if mode == "blocked_cv" and any(r.get("mean_block_rmse") is not None for r in tables.get("penalty_candidates", [])):
            fixed_part("blocked_validation", [2], "Equal-group validation loss for the inner penalty comparison.", source, references[1:])
    elif method == "regional_signal_contrasts" and summary.get("estimated", 0):
        add("projected_contrast", owner["formula"], "Covariance of the reported linear contrasts. The uncertainty field distinguishes sampling error from smoothed posterior uncertainty.", source, references)
        if "prespecified_window_family" in tables:
            card("window_family")
    elif method == "external_tail_intervals":
        if mode == "selective_interval" and "selective_intervals" in tables:
            card("selective_interval")
        elif "effect_intervals" in tables and summary.get("estimated", 0):
            add("tail_inversion", owner["formula"], "Invert the run's specified pivot and externally fixed tail-spending curve at its per-effect error rate.", source, references)
    elif method == "measurement_qc":
        if "reference_blocks" in tables:
            mode = summary["scale_mode"]
            if mode == "propagated_variance":
                fixed_part("difference_variance", [0], "Variance of the measurement–prediction difference including the supplied covariance.", source, references[1:])
            fixed_part("block_score_and_rank", [1, 2], "Block maximum and conformal rank. For raw residuals use unit scale; an insufficient calibration rank yields an unbounded threshold.", source, references[:1])
            if summary.get("critical_score_squared_exact") is not None and summary.get("eligible_target_rows", 0):
                fixed_part("target_band", [3], "Calibrated band in measurement units with the selected scale.", source, references[:1])
            contrasts = tables.get("paired_calibration_contrast", [])
            if any(row.get("raw_sampling_variance_exact") is not None for row in contrasts):
                add("original_contrast", r"T_0=w^\top y,\quad {\rm Var}(T_0)=w^\top\Sigma_0w",
                    "Original linear contrast and its sampling variance from the stated covariance.", "workstation_qc_contrast.py:contrast", references[1:])
            if any(row.get("variance_propagation") == "first_order_delta" for row in contrasts):
                add("calibrated_contrast_delta", r"{\rm Var}(T_1-T_0)\simeq(\nabla T_1-\nabla T_0)^\top\Sigma(\nabla T_1-\nabla T_0)",
                    "First-order propagation for a calibrated contrast, including shared standards and the covariance with its original estimate.", "workstation_qc_contrast.py:contrast", references[1:])
            if any(row.get("repeat_covariance_source") and row.get("variance_propagation") == "exact_fixed_linear_weights" for row in contrasts):
                card("repeat_contrast_covariance")
        elif mode == "paired_projection_review" and "projection_groups" in tables:
            card("paired_projection_review")
        elif mode == "frozen_prediction_loss" and "prediction_loss_components" in tables:
            card("frozen_prediction_loss")
        elif mode == "haplotype_reference" and tables.get("haplotype_reference_envelope"):
            add("posterior_predictive_counts", r"Y_g\mid r,n\sim{\rm BetaBinomial}(n,A_g,A_+-A_g),\quad A_g=r_g+|g|a",
                "Posterior predictive count for a callable group using its reference count and fixed prior mass per member; equal-tail bounds adjust for the declared number of groups.", "workstation_haplotype_qc.py:run", result["references"])
        elif mode == "haplotype_phenotype" and tables.get("haplotype_phenotype_audit"):
            add("carrier_band", r"m_g={\rm median}(y_{\rm train,g}),\quad s_i=|y_i-m_g|,\quad k=\lceil(n_{\rm cal,g}+1)(1-\alpha_g)\rceil,\quad I_g=[m_g-s_{(k)},m_g+s_{(k)}]",
                "Strata match observable haplotype group, ancestry and environment. A finite band needs a training median and enough scored calibration observations for the planned rank.", "workstation_haplotype_qc.py:phenotype", result["references"])
        elif mode == "metadata_dictionary" and "metadata_audit" in tables:
            add("dictionary_lookup", r"f_D(x)=D[x]\ (x\in{\rm dom}(D)),\qquad f_D(x)=x\ (x\notin{\rm dom}(D))",
                "Candidate alias mapping from the supplied dictionary. Rows with missing values or identifier collisions retain their audit status. A derived copy follows the requested action and reviewed hashes.", "workstation_metadata_qc.py:run")
    elif method == "regional_ld_sensitivity":
        if "scenario_results" in tables and summary.get("completed_scenarios", 0):
            add("one_signal_bf", owner["formula"], "Single typed signal Bayes factor conditional on the scenario's score covariance.", source, references[:1])
            add("posterior_normalization", owner["formulae"][2], "Normalize null and variant posterior weights under the supplied priors.", source, references[:1])
        if tables.get("exact_ld_group_membership"):
            card("exact_ld_groups")
        if ("scenario_results" in tables and result.get("ld_rank", 0) < summary.get("variants", 0)
                and any(row["noise_variance"] == 0 for row in tables["scenario_results"])):
            card("ld_support_check")
        if result.get("null_calibration"):
            add("null_grid_likelihood", owner["formulae"][3], "Evaluate the noise-variance grid using the external null blocks.", "finemap.py:_null_calibration", references[4:])
        if mode == "fixed_covariance_certificate" and "candidate_certificates" in tables:
            card("fixed_covariance_certificate")
            if summary["algorithm"] == "deterministic_spectral_series":
                card("fixed_covariance_spectral_series")
            card("fixed_covariance_weight_interval")
        elif mode == "reference_panel_envelope":
            if summary.get("models_with_sets", 0):
                add("per_panel_set", result["formulae"][0], "Tie-complete set using unconditional posterior mass within each evaluated model.", "workstation_reference_envelope.py:run_envelope", result["references"][:2])
            if summary.get("certified"):
                add("union_certificate", result["formulae"][1], "Computed union and its minimum model-conditional posterior mass.", "workstation_reference_envelope.py:run_envelope", result["references"][:2])
            if summary.get("minimum_intersection_mass") is not None:
                add("intersection_mass", result["formulae"][2], "Minimum model-conditional mass of the intersection.", "workstation_reference_envelope.py:run_envelope", result["references"][:2])
            if tables.get("template_scenario_scores"):
                card("template_scores")
            if tables.get("template_joint_scenarios"):
                card("joint_template")
            if tables.get("whole_region_scenarios"):
                add("whole_region_statistic", result["formulae"][-1], "Regional quadratic score evaluated against the null covariance of each requested scenario. The family result reports scenario support and completeness.", "workstation_reference_envelope.py:run_envelope", result["references"])
    elif method == "orthogroup_prior_refit":
        if "candidate_membership" in tables:
            mode = summary["backend"]
            if mode == "native_mash":
                add("measurement_and_prior", owner["formula"], "Multivariate error model and fitted mixture of covariance components.", source, references)
            if "candidate_lists" in tables:
                add("held_group_selection", owner["formulae"][0], "Leave out the declared orthogroup and select a complete-tie prefix for each trait and family.", source)
        elif mode == "orthogroup_member_covariance" and "member_effects" in tables:
            card("orthogroup_member_covariance")
            if summary.get("input_representation") == "centered_qr":
                card("member_centered_qr")

    # Keep native result fields (including historical 'formulae' or 'references') intact.
    result["declared_catalog"] = deepcopy(declared)
    result["formulas"] = equations
    result["calculation_provenance"] = dict(
        mode=mode, dispatcher=source,
        formula_status="branch_equations" if equations else "see_native_result_and_dispatcher",
        formula_ids=[r["id"] for r in equations],
        reference_urls=list(dict.fromkeys(url for r in equations for url in r["reference_urls"])),
        scope="formulas lists equations traced to this execution. declared_catalog documents available modes and background sources; native formulae and references retain their original scope.")

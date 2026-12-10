# Effect resolution, carrier identifiability and functional interpretation

[中文输入指南](method_extensions_zh.md) · [Core methods](METHODS.md) · [Input formats](INPUTS.md)

ORYVIA provides three complementary analyses after association estimation: resolution of effect rankings from saved posterior distributions, identifiability of paired haplotype carrier columns, and functional over-representation of selected genes. The LD annotation workflow supplies a traceable route from associated variants to gene lists. Each analysis retains its own observational unit and comparison scope; none changes the upstream association estimates or primary candidate ranking.

| Module | Unit of analysis | Question answered | Implementation |
|---|---|---|---|
| Posterior resolution | Candidate–trait–model marginal distribution | Which effect orders remain distinguishable after simultaneous uncertainty is included? | [`posterior_resolution.py`](../posterior_resolution.py) |
| Pair identifiability | Two binary carrier columns on matched materials | Can the two columns be separated after covariate adjustment, and which existing unmeasured materials change that geometry? | [`pair_identifiability.py`](../pair_identifiability.py) |
| LD annotation | Variant pairs, genomic intervals and gene overlaps | Which annotated genes overlap the specified LD-supported region? | [`genomic_annotation.py`](../genomic_annotation.py) |
| Functional evidence | Unique genes and supplied gene sets | Which annotations are over-represented relative to the genes eligible for selection? | [`functional_evidence.py`](../functional_evidence.py) |

## 1. Resolution of posterior effect rankings

### Saved distributions and comparison families

The input is a saved marginal Gaussian mixture for each candidate, with arrays `weights`, `means` and `sds`. A component with zero standard deviation represents a point mass. The native format stores `components` with matching `pattern_rows`; the GWAS format stores a `components` object within each posterior row. Mean and standard deviation alone do not reconstruct these distributions. Native multivariate shrinkage provides one source of such saved marginals. [Urbut et al., 2019](https://doi.org/10.1038/s41588-018-0268-8)

For candidate (j), the saved favourable effect is (B_j), with distribution

```math
P_j=\sum_{h=1}^{H_j}w_{jh}\mathcal N(\mu_{jh},s_{jh}^2),
\qquad w_{jh}\geq0,\quad\sum_h w_{jh}=1.
```

Here (h) indexes mixture components and (H_j) is their number; the degenerate distribution at (s_{jh}=0) retains its mass exactly. Effects, interval bounds and practical thresholds use the saved phenotype-effect unit. `direction` identifies the saved orientation; this step applies no second sign transformation.

Families are defined by `trait`, `source_model`, `posterior_model`, `direction`, `unit`, `scale`, `estimand` and `ranking_identity_tier`. Thus separate traits, models, scales and single-member/shared/alias identities are not pooled. Missing metadata remain explicitly unreported and should be completed before scientific comparison. Explicit conflicts between component and row metadata, or between aliases of one family field, exclude that record and retain the conflicting declarations. Rows with explicit withheld, failed or non-converged source status are excluded from ranking; available marginal diagnostics and exclusion reasons remain visible. Identical duplicate candidates are collapsed, whereas conflicting duplicates are excluded. Stable selection identifiers combine candidate identity with the complete family; original source identifiers remain separate.

### Simultaneous intervals and partial order

For the (J) eligible unique candidates in one family, let (Q_j(u)) denote a generalized marginal quantile and let (0<\alpha<1). ORYVIA constructs closed intervals

```math
L_j=Q_j\!\left(\frac{\alpha}{2J}\right),\qquad
U_j=Q_j\!\left(1-\frac{\alpha}{2J}\right).
```

Tail calculations include atoms and retain all positive component weights. Each outside-interval probability is at most (\alpha/J); the union bound therefore gives

```math
P\!\left(\bigcap_{j=1}^{J}\{L_j\leq B_j\leq U_j\}\mid\mathcal D,m\right)
\geq 1-\alpha.
```

This construction holds for any joint distribution consistent with the supplied marginals. Its coverage is conditional on the fitted model (m), including its saved hyperparameters, and applies separately to each family. It requires no independence assumption and does not estimate a joint posterior or a posterior probability of top-(k) membership.

Ranking larger favourable effects first, strict interval separation gives

```math
r_i^{\mathrm{best}}=1+\sum_{j\ne i}\mathbf1(L_j>U_i),\qquad
r_i^{\mathrm{worst}}=J-\sum_{j\ne i}\mathbf1(U_j<L_i).
```

These bounds cover every tie ordering consistent with the simultaneous intervals. A candidate is in the top-(k) set throughout this interval-compatible ordering if (r_i^{\mathrm{worst}}\leq k); it remains possible if (r_i^{\mathrm{best}}\leq k). These are rank-resolution statements, not new significance tests. The full eligible family is used even when only a few candidates are displayed.

Practical effect states are reported separately:

```math
\left(P(B_j<-\delta),\;P(-\delta\leq B_j\leq\delta),\;P(B_j>\delta)\right).
```

At (\delta=0), the middle probability is the point mass at zero. A positive threshold must be justified in the phenotype-effect unit, for example by a prespecified biologically meaningful difference.

| Parameter | Default and accepted values | Source and interpretation |
|---|---|---|
| `alpha` | `0.05`; finite value in `(0,1)` | User-selected family posterior error allocation; the default requests at least 0.95 model-conditional simultaneous mass. |
| `top_k` | `10`; positive integer | Follow-up capacity or display budget, not a significance threshold. Values above family size include the complete family. |
| `delta_by_trait` | No override; non-negative values for named traits | Uses an explicit override, otherwise the saved threshold, otherwise zero for direction alone. Positive overrides require a single unit and scale per selected trait. |
| `traits` | All actual source traits; optional unique subset | Defines the analysed trait scope. It does not truncate candidates within a family. |

Outputs include family metadata, exact marginal means, simultaneous intervals, rank bounds, practical-state probabilities, excluded rows and source hashes. The direct interface is `analyze_resolution(saved_result, config=None)`; the application uses [`run_crossdisciplinary`](../crossdisciplinary_lab.py) with `modules=["posterior_resolution"]` to preserve native, GWAS and workflow source context.

## 2. Identifiability of paired carrier effects

This diagnostic is useful when two haplotypes have similar, nested or complementary carrier patterns. Input consists of `genotype[n,p]` coded explicitly as `0/1`, unique `sample_ids[n]` and `hap_ids[p]`, one `phenotype[n]`, named `pairs`, and optional numeric `covariates[n,q]`. JSON `null` denotes missing observations. Phenotype values determine whether a material has been measured; they are not fitted by this diagnostic. The observed design for each pair includes materials with a measured phenotype, both carrier calls and all covariates.

Let (X=[x_a,x_b]) contain the two carrier indicators, and let (C) span the intercept and covariates. Frisch–Waugh–Lovell residualization gives

```math
R=(I-CC^+)X,\qquad G=R^\top R,
```

where (C^+) is the Moore–Penrose inverse and (G) is the residual carrier Gram matrix. Its diagonal entries are residual sums of squares. Conditional information for column (a) after adjustment for (b) is

```math
I_{a\mid b}=G_{aa}-\frac{G_{ab}^2}{G_{bb}}
\quad(G_{bb}>0),
```

with (I_{a\mid b}=G_{aa}) when the adjusted column (b) is zero. The implementation evaluates this quantity through residual-vector norms. These quantities describe OLS design information at unit residual variance; they are not estimates of genetic effect size. [Ding, 2020](https://doi.org/10.48550/arXiv.2009.06621)

Covariates are centred and normalized within each evaluated design, preserving their span with the intercept. Numerical rank uses

```math
\epsilon_{\mathrm{rank}}
=\sigma_{\max}([C,X])\max(n,q+3)\epsilon_{64},
```

where (\epsilon_{64}) is float64 machine precision. This dimension-scaled tolerance also removes projection roundoff before interpreting residual singular values. It follows the usual SVD rank criterion rather than a fitted biological threshold. [NumPy rank documentation](https://numpy.org/doc/stable/reference/generated/numpy.linalg.matrix_rank.html)

For every existing material with missing phenotype but complete carrier and covariate values, the diagnostic appends that actual design row and recomputes the covariate projection. It reports the change in rank and conditional information for that single added measurement. No phenotype is imputed. Several proposed measurements are not jointly optimized, and their individual gains must not be added as if independent.

Outputs contain counts for carrier states `00`, `01`, `10` and `11`, observed sample identifiers, residual rank, singular values, condition number, residual degrees of freedom and per-material design changes. Rank two establishes two estimable carrier directions in this OLS design; residual degrees of freedom and outcome variation remain relevant to a later effect fit. The calculation does not incorporate a kinship covariance or predict power.

The default `max_pairs=128` can be set to an integer from 1 to 512. The default `max_work_units=50000000` can be set from 1 to 500000000; the application may impose smaller request limits. These are computational budgets. The direct interface is `analyze_pair_identifiability(payload, config=None)`. The method-library interface can resolve one trait and explicitly selected pairs from an aligned `dataset_id`, retaining the selected columns, sample identities and source hashes.

## 3. From association regions to genes

The region workflow requires population genotypes plus matching reference annotation. It accepts genotype VCF, a dosage matrix with a variant map, or supported PLINK inputs through conversion; annotations may be GFF3, GTF, an NCBI feature table or explicitly defined BED. An assembly accession/version or documented custom assembly identity links these files. Sequence identifiers must match exactly or through explicit aliases. NCBI's GFF3 specification defines the reference annotation fields used here. [NCBI GFF3](https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/file-formats/annotation-files/about-ncbi-gff3/)

For lead marker (\ell) and nearby marker (j), LD is

```math
r_{\ell j}^{2}=
\frac{\left[\sum_{i\in S_{\ell j}}(g_{i\ell}-\bar g_\ell)(g_{ij}-\bar g_j)\right]^2}
{\sum_{i\in S_{\ell j}}(g_{i\ell}-\bar g_\ell)^2
 \sum_{i\in S_{\ell j}}(g_{ij}-\bar g_j)^2}.
```

Here (g) denotes unphased diploid dosage, (S_{\ell j}) contains samples observed at both markers, and each mean is calculated on that pair's samples. This is squared dosage correlation, with the same statistical definition distinguished as unphased LD in PLINK; the ORYVIA region calculation is implemented locally. [PLINK LD documentation](https://www.cog-genomics.org/plink/2.0/ld)

Within a declared non-negative `window_bp`, markers passing `r2_threshold` in `[0,1]` define the minimum-to-maximum coordinate envelope. `min_pair_n` defaults to 3 and accepts integers of at least 3; it is an eligibility floor, not evidence that three observations provide stable LD. The default sensitivity scenarios `0.2`, `0.5` and `0.8`, together with the chosen threshold, show how the envelope and gene count change. They are comparisons, not a parameter-optimization procedure. In the association workflow, the saved association cohort and eligible marker set determine the LD inputs.

All genes whose annotated segments overlap the envelope are retained. Coordinates are returned as 1-based inclusive; explicitly declared BED input is converted from 0-based half-open coordinates. An envelope can contain gaps between supported markers and is not a fine-mapping credible set. A separately selected fixed interval retains its identity as a user-defined interval.

“Explain the functions of these candidates” transfers all unique gene IDs from the chosen saved region, or all regions for one explicitly selected trait. The transfer preserves every gene–region relation and a snapshot of run, trait, lead marker, LD settings, assembly checks and input inventory. Pagination does not restrict this transfer. The tested background and functional annotation remain inputs to supply; gene coordinates in GFF do not establish either the eligible selection universe or pathway membership.

## 4. Functional over-representation

### Input universe and annotation identity

Supply a candidate gene set (C), the tested background (U), and exactly one annotation representation: `gmt_text`, `gene_sets` or `annotation_rows`. GMT contains one term per line: term ID, description, then tab-separated gene IDs. The structured table supports `gene_id`, `term_id`, `term_name`, `ontology`, `evidence_code`, `qualifier`, `relation`, `taxon_id` and `source_url`. The annotation metadata record species, NCBI taxon, gene ID namespace, source, release and propagation convention. [GMT specification](https://docs.gsea-msigdb.org/GSEA/Data_Formats/#gmt-gene-matrix-transposed-file-format-gmt)

The background consists of genes eligible under the same selection procedure, including the candidates. Record the sources and selection rules of both lists. This custom-background requirement follows the Gene Ontology enrichment guidance. [GO enrichment analysis](https://geneontology.org/docs/go-enrichment-analysis/)

Candidate and background IDs undergo the same explicit mapping. Repeated gene IDs and repeated memberships count once. Different namespaces require `id_mapping`; one-to-many mappings are excluded by default or expanded when explicitly selected, with unique target genes counted once. Candidates outside the mapped background cause an error. Conflicting taxon, namespace, entity type or release fields are rejected. Negative `NOT` annotations are excluded. Memberships are used as supplied, without automatic orthology transfer or GO ancestor propagation.

### Counts, test and multiplicity

For supplied term (t) with members (G_t), define

```math
N=|U|,\quad n=|C|,\quad K_t=|G_t\cap U|,\quad k_t=|G_t\cap C|.
```

Under uniform selection of (n) genes without replacement from (U), the over-representation probability is

```math
p_t=P(X_t\geq k_t)
=\sum_{x=k_t}^{\min(n,K_t)}
\frac{\binom{K_t}{x}\binom{N-K_t}{n-x}}{\binom{N}{n}},
\qquad
\mathrm{FE}_t=\frac{k_t/n}{K_t/N}.
```

This upper-tail hypergeometric test is equivalent to a one-sided Fisher exact test with alternative `greater` on `[[k,n-k],[K-k,N-K-n+k]]`. It is not the two-sided test used for a general contingency-table question. Probabilities and multiplicity adjustment are calculated in log space, with log probabilities retained for very small values. [SciPy hypergeometric distribution](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.hypergeom.html)

For the (M) eligible tested terms, sorted P values receive adjusted values

```math
q_{(i)}=\min\!\left(1,\min_{j\geq i}\frac{M c_M}{j}p_{(j)}\right),
\qquad c_M=1\;(\mathrm{BH}),\quad
c_M=\sum_{j=1}^{M}\frac1j\;(\mathrm{BY}).
```

The family includes every eligible supplied term across selected ontologies, including zero-overlap terms. BH is the default; its FDR guarantee uses independence or the applicable positive-dependence condition. BY supplies the arbitrary-dependence correction for valid P values. Neither procedure changes the gene-selection mechanism underlying the test. [Benjamini and Hochberg, 1995](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x); [Benjamini and Yekutieli, 2001](https://doi.org/10.1214/aos/1013699998)

| Parameter | Default and choices | Meaning |
|---|---|---|
| `alpha` | `0.05`; finite value in `(0,1)` | Reporting threshold for adjusted values; does not select genes or tune the model. |
| `adjustment` | `BH` or `BY` | Declared multiple-testing procedure. |
| `background_scope` | `tested` or `annotated_tested` | Full supplied universe by default; the latter explicitly restricts both lists to genes annotated in the selected source/ontologies. |
| `ambiguous_mapping` | `exclude` or `expand` | Treatment of one source ID mapping to several target genes. |
| `min_term_size`, `max_term_size` | `1`, `null`; positive integers with maximum ≥ minimum | Term membership within the chosen background. Defaults retain every nonempty eligible term without a size ceiling; set filters before testing. |
| `ontologies`, `evidence_codes` | `null` or nonempty lists | Optional declared restrictions; evidence-code filtering requires `annotation_rows`. |

The output reports counts, expected overlap, enrichment fold, P values, adjusted values, contributing genes, mapping exclusions and source versions. The eight exported tables cover terms, candidate annotations, term members, tested background, identifier mapping, annotation exclusions, excluded terms and annotation source.

The statistical unit is a gene. Several genes mapped from one LD region can be selected together, whereas the hypergeometric reference treats genes as uniformly sampled from the background. The result therefore describes annotation over-representation under this reference; it does not establish independent locus support or causal genes. A cell-cycle term identifies supplied functional membership, not a measured cell-cycle phase. Upstream effect rankings remain unchanged.

## 5. Reusing measured environmental-response descriptors

The environmental-response page can reuse the current aligned phenotype dataset. Select at least three measured conditions representing the same phenotype, then declare their unit and numeric scale. The server resolves the selected columns and material identities at submission, freezes their order and values, and records the dataset identity and source hashes. It retains rows complete across those columns and exports the excluded material identifiers. A disease-score matrix across pathogen strains therefore describes measured cross-strain response; it does not generate responses to unmeasured stresses.

The exported `response_phenotypes.tsv` contains `sample_id`, `response_mean`, `response_slope`, `response_ecovalence` and `response_deviation_rmse` for all retained materials. These are the existing environmental-response metrics without additional rescaling or fitting. Mean and deviation RMSE have the declared phenotype unit, slope is dimensionless, and ecovalence has squared units. Undefined slopes and deviations remain missing. The companion `response_phenotypes_metadata.json` records metric definitions, units, selected conditions, retained and excluded materials, matrix hash and the resolved source record. The decomposition, response formulas and their original methodological sources are described in [Environmental response structure](../README_ENVIRONMENT_STRUCTURE.md).

To test a response descriptor genetically, import this table as phenotypes alongside the relevant genotypes and select its direction, covariates and association model. The environmental index is estimated from the retained materials, so the exported descriptors depend on the selected conditions and material set. Exporting them does not itself launch GWAS or establish a genetic effect.

This route uses `POST /api/environment-structure`, with exactly one of `dataset_id`, `upload_id` or a direct `matrix`. For aligned data, each `environment_metadata` row names an actual `trait_id` and declares its `environment_id`, `phenotype`, `unit` and `scale`; `config.comparable_confirmed` records confirmation of those meanings. The resolved `input.json` can be replayed without the in-memory dataset, while `source.json` retains the original source identity. This API is distinct from the pair-identifiability adapter of `/api/method-library-run`.

## 6. Preparing and reusing an analysis

Start with the [functional input templates](../templates/functional_evidence/README.md). Replace the candidate list, tested background and memberships with study-specific inputs, then record their identities and selection rules. The included request is synthetic and demonstrates the input structure; it is not a biological annotation result.

<!-- workstation-source-only -->
The following Python example uses the same method-library executor as the application. Run it from the repository root in the configured ORYVIA Python environment. It creates a new result directory and retains the request, input, parameters, source receipt, methods and output tables.

```python
import json
from pathlib import Path
from method_library_service import execute_method

root = Path.cwd()
request = json.loads(
    (root / "templates/functional_evidence/request_example.json")
    .read_text(encoding="utf-8")
)
output = root / "functional_example_output"
output.mkdir(exist_ok=False)
result = execute_method(output, request, root)
print(result["execution_status"], output / "result.json")
```

The current `research_cli.py` exposes the broader workflow routes, not a `method-library` command. For example, this existing CLI command runs the declared synthetic workflow into a new directory:

```sh
python -I -X utf8 isolated_entry.py research_cli.py --example workflow --output workflow_example_output
```

For the extensions, use the application, the Python interfaces above or the documented [method-library API](../README_METHOD_LIBRARY_API.md).
<!-- /workstation-source-only -->

From the GenoEffects source distribution, validate the shipped functional example and run it into a new directory.

```sh
genoeffects analyze --request examples/templates/functional_evidence/cli_request.json --validate
genoeffects analyze --request examples/templates/functional_evidence/cli_request.json --output functional_example_output
```
 Pair templates are available through `historical_methods.example("pair_identifiability")`. Posterior resolution consumes saved exact components rather than a reconstructed table of summary statistics. Preserve complete result bundles when comparing analyses so that changes in selection, annotation release or effect-family definitions remain identifiable.

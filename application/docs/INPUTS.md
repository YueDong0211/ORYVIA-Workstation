# Input guide

Choose the route that matches the files already available. The import preview identifies the format; confirm the biological meaning of rows, columns and encodings before computation.

| Available data | Route | Required interpretation |
|---|---|---|
| Phenotypes and Hap matrix | Haplotype analysis | Material IDs; binary, diploid dosage or categorical coding; trait units and favourable direction. |
| Ordered outcome and a declared local marker matrix | Ordered phenotype analysis | Explicit low-to-high category order, independent observations, original sample/marker IDs and selected fixed covariates. |
| Quantitative outcome and mutually exclusive Hap labels at one locus | Locus-wide Hap test | Exactly one category per material, the declared locus and reference category; optional aligned K. |
| Numeric-score outcome and genotype matrix | Nested prediction validation | Material or explicit-group holdout, original rows, optional observed covariates and training-fitted PCA settings. |
| Phenotypes and VCF/VCF.gz | Genotype workflow | Matching material IDs, declared allele coding and quantitative traits. |
| BED/BIM/FAM or PGEN/PVAR/PSAM | Genotype workflow through PLINK 2 | Complete matching file set and chromosome convention. |
| Dosage table and variant map | Genotype workflow | Diploid dosages, marker IDs, effect allele and reference coordinates. |
| Existing rMVP/GEMMA/PLINK or standard results | GWAS import | Marker, trait, source model, effect and SE; P values and alleles where available. |
| GFF3/GTF/NCBI feature table | Locus annotation | The same assembly version as the variant coordinates. |
| FASTA and assembly report | Reference checking | Sequence names, aliases, lengths and accession/version. |
| FASTQ and reference | Optional mapping | Native Bowtie2, read layout and matching reference; output is SAM. |
| Saved exact posterior mixtures | Posterior resolution | Component weights, means and standard deviations, with trait, model, unit, direction, scale, estimand and candidate identity. |
| Binary carrier matrix and one phenotype | Pair identifiability | Matching material IDs, explicit Hap pairs, missing phenotype indicators and optional covariates. |
| One phenotype measured across three or more conditions | Environmental response structure | Actual condition columns, matched material IDs, common phenotype, unit and numeric scale. |
| Candidate genes, tested background and functional memberships | Functional evidence | Gene identifiers in a declared namespace, organism, annotation release and both selection rules. |

## Matrices and spreadsheets

CSV, TSV, XLS and XLSX can be previewed. Select the worksheet, header row, sample ID field and orientation. For a long table, select the material, feature and value columns. Duplicate material-feature entries require an explicit resolution; Hap calls are not averaged.

The standard wide layout uses `sample_id` in the first column and one trait or Hap per remaining column. IDs are matched as strings. Keep leading zeros and avoid converting identifiers to dates in spreadsheet software. Excel formulas are not executed; supply calculated values.

Hap coding must be selected explicitly: binary `0/1`, dosage `0/1/2`, or categorical. Categorical calls expand into category indicators within each locus, with the original mapping retained. Missing calls remain missing across the expanded indicators.

## Optional inputs

- **Covariates:** material-by-covariate table; declare categorical columns.
- **Kinship:** square, symmetric, positive-semidefinite matrix with matching row and column material IDs.
- **Groups:** `sample_id,group`, used by subgroup modules and explicit-group prediction validation.
- **Hap annotation:** `hap_id` plus optional `og_id`, `gene_id` and reference labels.

## Original matrices for the connected methods

The [study-workflow guide](study_workflow.md) describes continuation from a current aligned dataset or a specific saved analysis. Select the original phenotype, marker columns and covariates explicitly. A saved summary table cannot supply absent individual measurements. Each supplementary calculation retains its own frozen source; unrelated current data does not replace a selected saved source.

**Ordered phenotypes.** Supply `sample_ids`, `outcome`, `category_order`, `genotype` and `marker_ids`, with optional fixed `covariates` and `covariate_names`. Category labels need not be equal-spaced numbers; their low-to-high order is declared explicitly. All selected markers share one complete cohort. Confirm `independent_samples_confirmed: true` only for an independent-observation design. The fixed-effect ordinal module rejects K and does not inherit an earlier mixed model's covariance. See [ordered phenotype inputs](ordinal_association.md).

**One-locus categories.** Supply one mutually exclusive text category per original material, the quantitative outcome and the locus identity. The interface's category-table upload supports CSV, TSV, XLS and XLSX through the shared reader: select the worksheet and header row, then map sample ID and category columns. Every source ID must occur exactly once; row order may differ because labels are joined by exact ID. Duplicate, missing and unknown IDs are rejected. Choose the reference category after confirming labels. An optional K must cover the original sample order; its complete matrix is checked before exclusion. A category label table is not inferred from correlated binary carrier columns. See [locus-test inputs](hap_omnibus.md).

**Nested prediction.** Supply original sample-by-marker values and numeric outcomes; missing genotypes remain available for imputation from each training fold. Missing outcome or selected observed covariates causes recorded exclusion. Group holdout additionally requires one complete group label per original sample, loaded through the same exact-ID table flow. Groups remain intact in both outer and inner folds. Start without inherited genotype-derived covariates and use `n_pcs` when PCs should be learned within training. The validator does not automatically rebuild a global PC or other data-derived column supplied as an ordinary covariate. See [prediction-validation inputs](phenotype_validation.md).

Changing a category/group file, worksheet or header invalidates the previous column confirmation. Replacing labels also clears the previous reference category. IDs are text: `001`, `01` and `1` remain distinct. XLSX formulas and spreadsheet error cells are rejected; XLS cached-value limitations are recorded by the reader.

Portable examples are provided as full `module: method_library` requests in `examples/ordinal_association.json`, `examples/hap_omnibus.json` and `examples/phenotype_validation.json`. Application-local dataset/run IDs are resolved in the workstation before export; CLI replay contains actual arrays. When replacing example values with study data, replace the source description and set `synthetic: false`.

## Effect tables

Each row represents a marker or Pattern, trait and source model. Effect and SE must share the same allele encoding, scale and estimand. Report the analysed testing universe and any prior filtering. A P-only table supports plots; posterior magnitude estimation requires effect and SE.

## Causal-analysis inputs

The Bayesian g-formula accepts one continuous outcome, one binary exposure and selected pre-exposure covariates from the current aligned dataset or its JSON template. CAUSE accepts paired genome-wide exposure/outcome effects and SEs, both allele pairs, matching assembly identifiers and explicit LD-pruned sets. Its template uses aligned column arrays to keep large inputs compact. The [causal-analysis guide](causal_analysis.md) defines the two input contracts, units, sample-overlap metadata and native environment.

## References

Use a reference assembly accession with its version, or a documented versioned custom assembly name. FASTA, genotype coordinates and annotations must refer to that assembly. Supply an assembly report or an explicit alias map where sequence names differ. ORYVIA checks compatibility; it does not perform coordinate liftover.

## Templates and examples

The interface downloads templates for phenotypes, haplotypes, groups, covariates, kinship, annotations and standard GWAS results. Files in `templates/` show formats. Files in `demo/` and the public example runs are synthetic and demonstrate calculations; they are not observations from a biological study.

## Inputs for effect and gene interpretation

**Posterior resolution.** Use the saved fitted distributions: `weights`, `means` and `sds`, including zero-variance components. Native results provide `components` and matching `pattern_rows`; GWAS posterior rows contain a `components` object. A table of posterior means and standard deviations alone is insufficient. The source effect is already oriented favourably. Trait units and model/identity metadata determine comparison families; source exclusions and convergence states remain attached.

**Pair identifiability.** Supply `genotype[n,p]`, `sample_ids[n]`, `hap_ids[p]`, `phenotype[n]` and explicit `pairs`; optional `covariates[n,q]` use the same sample order. Carrier values are `0/1`, with JSON `null` for missing values. Dosage is not converted to carrier status automatically. The interface can instead select one actual trait and named Hap pairs from the current aligned dataset. The server freezes those columns and their source identities before the calculation starts.

**Environmental response.** Select the current aligned phenotype dataset or upload a table, then explicitly choose at least three comparable conditions. Declare the common phenotype, unit and numeric scale. The dedicated `/api/environment-structure` endpoint accepts exactly one of `dataset_id`, `upload_id` or a direct `matrix`; aligned requests supply `environment_metadata` and `config`, with source material identities resolved by the server. The selected input is frozen before queueing. `response_phenotypes.tsv` exports the mean, slope, ecovalence and deviation RMSE for retained materials; download its metadata file alongside it. Reimport the table as phenotypes when designing a separate genotype association analysis. Detailed units, missingness and replay records are described in [Environmental response structure](../README_ENVIRONMENT_STRUCTURE.md).

**Functional evidence.** The [template directory](../templates/functional_evidence/README.md) contains candidate and background lists, GMT and annotation-table layouts, metadata and a complete synthetic request. Candidate and background lists use one gene ID per row. Supply exactly one of `gmt_text`, `gene_sets` or `annotation_rows`. Record `species`, `taxon_id`, `entity_type="gene"`, `id_namespace`, annotation `source` and `version`, plus candidate/background source and selection rule. Different ID systems require an explicit `id_mapping`; protein or transcript identifiers must first be resolved to genes.

The tested background contains every gene eligible under the original selection procedure, including the candidates. It is not automatically replaced by all genes in a GFF file. The LD-to-function action transfers candidates and their complete gene–region provenance from one region or one explicitly selected trait, while leaving the background and functional memberships to be supplied. See the [English methods](method_extensions.md) or [中文学习指引](method_extensions.md) for parameter choices and result interpretation.

## Genotype values and effect units

Declare what each cell measures before fitting a model. A column containing 0 to 4 could encode a tetraploid allele count or five unordered labels. The largest observed value cannot establish ploidy.

| Observation | Accepted representation | Interpretation |
| --- | --- | --- |
| Carrier status | 0 for absent, 1 for present | A one-unit contrast compares carriers with noncarriers. The mean is the carrier fraction. |
| Allele count | An integer from 0 to the declared ploidy \(P\) | An additive coefficient is expressed per extra copy of the counted allele. |
| Expected allele count | A finite dosage from 0 to \(P\), including fractional values | The coefficient is per unit of expected dosage. Use a route that accepts fractional dosages. |
| Unordered category | Literal labels such as A, C, G, T or Hap1, Hap2 | A category indicator compares one label with the other observed labels at that locus. All indicators derived from a missing call stay missing. |

For the block GLM, declare a fixed ploidy from 1 to 127. At a biallelic VCF site, GT must have exactly \(P\) allele indices of 0 or 1. Partial calls, an incompatible allele index or a ploidy mismatch yield a missing call and a diagnostic. In DS mode, supply the expected ALT count. The importer keeps fractional dosage and does not substitute GT for a missing DS. Other model adapters can require diploid input. The individual-level effects route accepts integer diploid counts in dosage mode.

For observed samples \(O_j\) at biallelic locus \(j\), the counted-allele frequency is \(\widehat f_j=\sum_{i\in O_j}g_{ij}/(P|O_j|)\), and the minor-allele frequency is \(\min(\widehat f_j,1-\widehat f_j)\). An entirely missing locus has no frequency estimate. This calculation requires copy counts or expected copy counts. Applying it to a carrier indicator changes the quantity being estimated.

In categorical mode, labels such as A/G and G/A remain distinct unless harmonised before import. Declare any equivalences, missing markers and the reference assembly. A genuine zero is an observed value. Retain the original material identifiers and check the number of matched samples at import. [VCF specification](https://samtools.github.io/hts-specs/VCFv4.5.pdf)

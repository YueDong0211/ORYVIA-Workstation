Paired environmental response example

All values are synthetic. Use workflow_environment_phenotype.tsv with the
existing workflow_genotypes.vcf and workflow_annotation.gff3 examples.
The shared reference is custom:oryvia_demo_v1. Confirm this identity for the
genotype and annotation sources before candidate-gene annotation.

Each row is one sample. The two columns are the same height phenotype measured
in two declared environments, with the same unit (cm). The example adds
D_i = -3 + 0.7 * (i mod 7), with zero-based row i, to the existing synthetic
height to produce the target column. This construction illustrates file layout
and paired calculations; it is not an observed environmental response.

workflow_environment_metadata.tsv records the column definitions.
workflow_environment_contrasts.tsv describes target minus baseline.
workflow_environment_config.json contains the equivalent API configuration.
In the interface, enter the metadata and choose baseline and target columns.
The metadata/contrast TSV files are reference templates, not phenotype tables.

The derived column is height_change_cm. Its favorable direction remains
unknown until the study goal specifies whether an increase or decrease matters.
Original and derived columns can then be analysed separately with the selected
association model. These separate scans are not a joint multi-environment model.

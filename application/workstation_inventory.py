"""Source-backed capability inventory. Availability is not an analysis result."""
from pathlib import Path
from datetime import datetime, timezone
import json
import importlib.metadata
import os
import platform
import sys

HERE = Path(__file__).resolve().parent
SOURCES = {
    'plink_qc': {'title': 'PLINK 2 · input filtering', 'url': 'https://www.cog-genomics.org/plink/2.0/filter'},
    'sample_diff': {'title': 'PLINK 2 · pairwise dosage comparisons', 'url': 'https://www.cog-genomics.org/plink/2.0/diff'},
    'plink_assoc': {'title': 'PLINK 2 · association analysis', 'url': 'https://www.cog-genomics.org/plink/2.0/assoc'},
    'mash': {'title': 'mashr · posterior summaries', 'url': 'https://stephenslab.github.io/mashr/articles/intro_mash.html'},
    'ncbi': {'title': 'NCBI · GFF3 annotation', 'url': 'https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/file-formats/annotation-files/about-ncbi-gff3/'},
    'rmvp': {'title': 'rMVP', 'url': 'https://github.com/xiaolei-lab/rMVP'},
    'susie': {'title': 'SuSiE RSS · summary statistics and matched LD', 'url': 'https://stephenslab.github.io/susieR/articles/finemapping_summary_statistics.html'},
    'sommer': {'title': 'sommer · spatial and environmental covariance models', 'url': 'https://cran.r-project.org/package=sommer'},
    'saige': {'title': 'SAIGE · scalable binary-trait mixed-model scans', 'url': 'https://saigegit.github.io/SAIGE-doc/'},
    'bcftools': {'title': 'BCFtools', 'url': 'https://samtools.github.io/bcftools/bcftools.html'},
    'bowtie2': {'title': 'Bowtie 2', 'url': 'https://bowtie-bio.sourceforge.net/bowtie2/manual.shtml'},
    'residuals': {'title': 'NIST · graphical residual analysis', 'url': 'https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd44.htm'},
    'loco': {'title': 'FaST-LMM · leave-one-chromosome-out analysis', 'url': 'https://fastlmm.github.io/FaST-LMM/'},
    'environment': {'title': 'Gauch & Zobel (1988) · yield trial decomposition', 'url': 'https://doi.org/10.1007/BF00288824'},
    'ash': {'title': 'Stephens (2017) · empirical Bayes adaptive shrinkage', 'url': 'https://doi.org/10.1093/biostatistics/kxw041'},
}

# Each row names actual executable source, a UI route and its dependency.
FEATURES = [
    ('tables', 'input', 'intake', ['table_intake.py','io_tables.py'], 'python', 'native', 'plink_qc'),
    ('variants', 'input', 'sources', ['genomic_annotation.py','generic_workflow.py'], 'python', 'native', 'plink_qc'),
    ('plink', 'input', 'sources', ['generic_workflow.py'], 'plink2', 'adapter', 'plink_qc'),
    ('reads', 'input', 'read-mapping', ['read_mapping.py'], 'bowtie2', 'adapter', 'bowtie2'),
    ('qc', 'quality', 'workflow', ['association_quality.py'], 'python', 'native', 'plink_qc'),
    ('sample_identity', 'quality', 'workflow', ['sample_identity.py','generic_workflow.py'], 'python', 'native', 'sample_diff'),
    ('reference', 'quality', 'reference-library', ['assembly_audit.py','reference_library.py'], 'python', 'native', 'ncbi'),
    ('design', 'design', 'workflow', ['study_design.py','io_tables.py'], 'python', 'native', 'plink_assoc'),
    ('environment', 'design', 'environment-structure', ['environment_structure.py','stress_response.py'], 'python', 'native', 'environment'),
    ('structure', 'structure', 'workflow', ['gwas_models.py','structure_ld.py'], 'python', 'native', 'plink_qc'),
    ('loco', 'structure', 'workflow', ['association_quality.py','gwas_models.py'], 'python', 'native', 'loco'),
    ('linear', 'association', 'workflow', ['gwas_models.py','generic_workflow.py'], 'python', 'native', 'plink_assoc'),
    ('farmcpu', 'association', 'workflow', ['gwas_farmcpu.R','gwas_models.py'], 'farmcpu', 'adapter', 'rmvp'),
    ('batch', 'association', 'research-extensions', ['research_extensions.py'], 'python', 'native', 'plink_assoc'),
    ('residuals', 'association', 'workflow', ['gwas_residual_diagnostics.py'], 'python', 'native', 'residuals'),
    ('posterior', 'effect', 'workflow', ['gwas_adapter.py','exploration_posterior.py','engine.py'], 'python', 'native', 'ash'),
    ('mash', 'effect', 'data', ['mash_bridge.py','mash_adapter.R'], 'mashr', 'adapter', 'mash'),
    ('sensitivity', 'effect', 'research-hub', ['supplement_modules.py','exploration.py'], 'python', 'native', 'mash'),
    ('genes', 'annotation', 'genomic', ['genomic_annotation.py'], 'python', 'native', 'ncbi'),
    ('gwas_figures', 'figures', 'figures', ['standard_gwas_figures.py'], 'python', 'native', 'plink_assoc'),
    ('effect_figures', 'figures', 'figures', ['publication_figures.py','phenotype_graph.py'], 'python', 'native', 'mash'),
    ('export', 'figures', 'history', ['saved_records.py','workstation_extensions.py'], 'python', 'native', 'plink_assoc'),
]
EXTENSIONS = [
    {'id':'calling','stage':'input','source':'bcftools'},
    {'id':'replicates','stage':'design','source':'sommer',
     'scope':'External sommer covariance structures and design-adjusted trait workflows; the separate ORYVIA gxe_mixed and generalized_kinship modules already model their declared repeat/block kernels.'},
    {'id':'binary','stage':'association','source':'saige',
     'scope':'External SAIGE genome-wide binary-trait scans; the separate native MCMCglmm route already fits selected binary/ordinal/Poisson-lognormal predictors with kinship.'},
    {'id':'fine_mapping','stage':'annotation','source':'susie',
     'scope':'External summary-statistics plus matched-LD SuSiE RSS; individual-design SuSiE and conditional/joint GLS are already available through the ORYVIA method library.'},
]

def inventory(root=None):
    root = Path(root or HERE).resolve()
    try:
        runtime = json.loads((root/'runtime_environment.json').read_text(encoding='utf8'))
    except (OSError, ValueError):
        runtime = {}
    # A copied startup receipt belongs to its original machine and project.
    from runtime_isolation import environment_fingerprint
    if (runtime.get('project') != str(root) or runtime.get('platform',{}).get('system') != platform.system()
        or runtime.get('python',{}).get('executable') != sys.executable
        or runtime.get('isolation_fingerprint') != environment_fingerprint(root)):
        runtime = {}
    from platform_runtime import find_executable
    packages = {k:bool(runtime.get('python',{}).get(k)) for k in ('numpy','scipy','pandas','openpyxl')}
    for name in ('matplotlib','xlrd','PyMuPDF'):
        try:
            dist = importlib.metadata.distribution(name)
            location = Path(dist.locate_file('')).resolve()
            packages[name] = bool(runtime) and (location.is_relative_to(root) or root == HERE)
        except importlib.metadata.PackageNotFoundError:
            packages[name] = False
    dependencies = {'python': all(packages.get(k) for k in ('numpy','scipy','pandas'))}
    for name in ('mashr','farmcpu'):
        dependencies[name] = bool(runtime.get('R',{}).get('modules',{}).get(name,{}).get('available'))
    dependencies['plink2'] = bool(find_executable('plink2','HAP_PLINK2','runtime/plink2/plink2.exe',root=root))
    wrappers = any(os.environ.get(k) for k in ('HAP_BOWTIE2','HAP_BOWTIE2_BUILD'))
    direct = any(os.environ.get(k) for k in ('HAP_BOWTIE2_ALIGN_S','HAP_BOWTIE2_ALIGN_L','HAP_BOWTIE2_BUILD_S','HAP_BOWTIE2_BUILD_L'))
    if wrappers and direct:
        dependencies['bowtie2'] = False
    elif wrappers or (platform.system() != 'Windows' and not direct):
        dependencies['bowtie2'] = bool(find_executable('bowtie2','HAP_BOWTIE2',root=root) and find_executable('bowtie2-build','HAP_BOWTIE2_BUILD',root=root))
    else:
        dependencies['bowtie2'] = all(find_executable('bowtie2-'+part+'-s','HAP_BOWTIE2_'+part.upper()+'_S','runtime/bowtie2/bowtie2-'+part+'-s.exe',root=root) for part in ('align','build'))
    rows = []
    for ident,stage,route,files,dependency,kind,source in FEATURES:
        present = all((root/f).is_file() or (f.endswith('.py') and (root/f).with_suffix('.pyd').is_file()) for f in files)
        needed = ['numpy','scipy','pandas']
        if ident == 'tables': needed += ['openpyxl','xlrd']
        if ident in ('residuals','gwas_figures','effect_figures'): needed += ['matplotlib']
        ready = dependencies[dependency] and all(packages.get(k) for k in needed)
        rows.append({'id':ident,'stage':stage,'route':route,'implementation':kind,
                     'implementation_present':present,'dependency':dependency,
                     'availability':'ready' if present and ready else 'needs_setup' if present else 'missing',
                     'required_python_packages':needed,
                     'evidence_files':files,'source':SOURCES[source]})
    return {'schema':'oryvia.workstation_inventory.v1','generated_at':datetime.now(timezone.utc).isoformat(),
            'scope':'Software inventory and last startup checks; not completion or validation of a user study.',
            'stages':['input','quality','design','structure','association','effect','annotation','figures'],
            'features':rows,'extensions':[{**x,'implementation':'external','source':SOURCES[x['source']]} for x in EXTENSIONS],
            'dependencies':dependencies,'python_packages':packages}

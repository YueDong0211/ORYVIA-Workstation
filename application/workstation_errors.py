"""Input diagnostics for API clients and the desktop interface."""

MESSAGES = {
    'assembly_digest': (
        "The file for {label} has a different SHA-256 checksum from the recorded upload. Check the file and import it again.",
        "{label} 的文件内容与登记的 SHA-256 不一致，请核对文件或重新导入。",
    ),
    'assembly_files': (
        "Supply the files for {label} as a mapping of file type to upload ID.",
        "{label} 的文件列表格式错误。",
    ),
    'assembly_source': (
        "Choose one source per assembly row: a reference record or uploaded files.",
        "同一行请选择本地参考库记录或上传文件。",
    ),
    'assembly_file_type': (
        "Unknown assembly file type {role}. Choose genbank, proteins, genome, gff3 or package.",
        "未知的组装文件类型 {role}。",
    ),
    'assembly_upload_incomplete': (
        "An upload for {label} is incomplete. Finish the upload before starting the comparison.",
        "{label} 有文件尚未上传完整。",
    ),
    'assembly_upload_changed': (
        "A file for {label} differs from its upload record. Import the file again.",
        "{label} 的文件与上传记录不一致。",
    ),
    'assembly_input_missing': (
        "For {label}, upload at least one assembly file or select a reference-library record.",
        "{label} 需要至少一个文件或本地参考库记录。",
    ),
    'assembly_package_conflict': (
        "Select the NCBI archive on its own, or provide the files that make up a single assembly.",
        "请单独选择 NCBI 压缩包，或选择组成一套组装的文件。",
    ),
    'assembly_genome_missing': (
        "Upload the genome FASTA from the same assembly version as the GFF3 file for {label}.",
        "{label} 的 GFF3 需要同一组装版本的基因组 FASTA。",
    ),
    'assembly_sample_duplicate': (
        "Sample ID {sample} occurs more than once in {species}. Check the material identifiers.",
        "{species} 中材料编号 {sample} 重复，请核对独立材料身份。",
    ),
    'assembly_count': (
        "Provide at least two assemblies. You can also use one NCBI archive containing multiple assemblies.",
        "选择至少两份组装，也可以一次加载包含多个组装的 NCBI 包。",
    ),
    'assembly_row': (
        "Provide one record per assembly or select an archive containing multiple assemblies.",
        "请逐行提供组装，或选择含多个组装版本的压缩包。",
    ),
    'assembly_archive_empty': (
        "No assembly record was found in the archive for {base}.",
        "{base} 的压缩包中找不到组装记录。",
    ),
    'assembly_name_duplicate': (
        "The assembly name {label} is repeated. Give each assembly a distinct name.",
        "重复的组装名称 {label}。",
    ),
    'assembly_taxon': (
        "The species entered for {label} differs from the organism in the sequence annotation. Check the sample and annotation.",
        "{label} 填写的物种与序列注释不一致。",
    ),
    'feedback_id': (
        "Invalid feedback ID. Open the saved feedback entry and try again.",
        "无效反馈编号",
    ),
    'feedback_length': (
        "Enter a description between 5 and 12,000 characters long.",
        "请填写5至12000字的问题说明",
    ),
    'feedback_category': (
        "Select a feedback category: interface, calculation, methods, data, feature or other.",
        "请选择有效的问题类型",
    ),
    'feedback_state': (
        "Select a feedback status: open, in_progress or resolved.",
        "无效反馈状态",
    ),
    'feedback_missing': (
        "The requested feedback entry could not be found.",
        "未找到反馈记录",
    ),
    'mobile_network': (
        "No local network address is available. Connect the phone and computer to the same network and try again.",
        "未找到局域网地址，请先让电脑与手机连接同一个网络。",
    ),
}


def input_error(code, *, kind=ValueError, **fields):
    english, chinese = MESSAGES[code]
    error = kind(english.format(**fields))
    error.oryvia_code = code
    error.oryvia_translations = {'zh-Hans': chinese.format(**fields)}
    return error


def error_response(error):
    result = {'error': str(error)}
    if hasattr(error, 'oryvia_translations'):
        result.update(code=error.oryvia_code, translations=error.oryvia_translations)
    return result

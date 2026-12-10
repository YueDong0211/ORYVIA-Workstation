"""Definitions shown before opening the nine linked workstation workflows."""
from functools import lru_cache
import json
from pathlib import Path

import core_formula_definitions as core
from biology_extensions import REFERENCES as BIOLOGY_REFS
from engine import REFERENCES as ENGINE_REFS
from genomic_annotation import REFERENCES as REGION_REFS

CORRELATIONS = "https://stephenslab.github.io/mashr/articles/intro_correlations.html"
SOFT_THRESHOLD = "https://doi.org/10.1137/080738970"
DOSAGE = "https://www.cog-genomics.org/plink/2.0/ld"
BED = "https://genome.ucsc.edu/FAQ/FAQformat.html#format1"
GFF = "https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/file-formats/annotation-files/about-ncbi-gff3/"


def record(ident, latex, meaning, symbols, units, assumptions, urls, *anchors):
    return dict(id=ident, latex=latex, meaning=meaning, symbols=symbols, units=units,
                assumptions=[assumptions], reference_urls=urls, source_anchors=list(anchors))


@lru_cache(maxsize=1)
def definitions():
    """The catalogue deep-copies these records for each consumer."""
    cards = {c["id"]:c for c in json.loads(Path(__file__).with_name("exploration_catalog.json").read_text("utf8"))["cards"]}
    formulas = {
        "adjusted_association":[core.OBSERVED,core.NULL,core.REML,core.OLS,core.GLS,core.PREFERENCE,
                                core.STUDENT_LOG,core.RAW_REFERENCE],
        "posterior_recovery":[core.EB_GRID,core.EB_LOSS,core.EB_OPTIMALITY,core.EB_POST,
                              core.MASH_POST,core.ORIENTATION,core.SUMMARY,core.ENVELOPE],
        "material_influence":[core.LOO],
    }
    titles = {r["url"]:r.get("title",r.get("citation")) for r in [*ENGINE_REFS,*BIOLOGY_REFS,*REGION_REFS]}
    titles.update({
        core.QR:"SciPy — QR decomposition", core.MASH:"Urbut et al. — Flexible statistical methods for estimating and testing effects in genomic studies with multiple conditions",
        core.MASH_DATA:"mashr — mash_set_data", core.MASH_FIT:"mashr — mash",
        "https://docs.scipy.org/doc/scipy/reference/optimize.minimize-slsqp.html":"SciPy — SLSQP",
        "https://doi.org/10.1093/biomet/76.2.375":"Böhning — Monotone step-length algorithms for mixture likelihoods",
        "https://doi.org/10.1080/10618600.2019.1689985":"Kim et al. — Maximum likelihood estimation of mixture proportions",
        "https://stephenslab.github.io/mixsqp/reference/mixsqp.html":"mixsqp — Mixture proportions on a simplex",
        "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.t.html":"SciPy — Student t distribution",
        "https://dlmf.nist.gov/8.17.E7":"NIST Digital Library of Mathematical Functions — Incomplete beta functions",
        "https://doi.org/10.1017/S0305004100016595":"Cochran — Distribution of quadratic forms in a normal system",
        "https://doi.org/10.1002/sta4.398":"A (non-central) chi-squared mixture of non-central chi-squareds is (non-central) chi-squared",
        SOFT_THRESHOLD:"Cai, Candès & Shen — A singular value thresholding algorithm for matrix completion",
        "https://numpy.org/doc/stable/reference/generated/numpy.linalg.svd.html":"NumPy — Singular value decomposition",
    })
    for card_id in ("B01","B02","B03","H09"):
        for r in cards[card_id]["references"]:
            if r.get("url"):
                titles.setdefault(r["url"],r.get("title") or r.get("text") or r.get("citation") or r["url"])

    # These three cards already match their runtime outputs' formula_ids.
    biology = {
        "joint_contrasts":("B01", "对比均值、SD 和区间使用声明的共同效应单位，方差为其平方，权重和方向概率无量纲。",
            "使用实际保存的 alpha=0 原生拟合。SIMPLE 与 EM 分别计算，SUPPLIED_V 逐携带模式查找误差相关。非零系数对应的条件须可估且可比较。有利方向先将系数乘方向符号。",
            [core.MASH,CORRELATIONS],["biology_extensions.py:recover_joint_posterior","biology_extensions.py:contrast_summary","biology_extensions.py:joint_contrasts"]),
        "subgroup_support":("B02", "n 是观测材料数。I 是按固定协方差形状调整的基因型平方信息，R 为无量纲保留比例。",
            "需至少两个已命名亚群。携带为 x>0，非携带为 x=0。按性状和携带列的共同观测掩码复用零模型协方差。组内对协方差子矩阵求逆。无可回放协方差时只报告支持计数。",
            [core.LMM],["biology_extensions.py:subgroup_support","biology_extensions.py:_projection_information"]),
        "annotation_discrimination":("B03", "计数单位为上传注释记录或 Hap。ID、冲突字段及归因状态是分类标签。",
            "按上传的 Hap ID 精确匹配。同一字段出现多个非空值优先标为冲突。有基因 ID、参考来源及版本才标记为有来源的精确映射。OG、标签和缺少记录各自保留。相同携带模式成员共享关联归因。",
            [cards["B03"]["references"][0]["url"]],["biology_extensions.py:annotation_discrimination"]),
    }
    for ident,(card_id,units,conditions,urls,anchors) in biology.items():
        card = cards[card_id]
        formulas[ident] = [record(f"workflow.{card_id}.{i}",equation,card["interpretation"],
                                  {"符号":card["symbols"]},units,conditions,urls,*anchors)
                           for i,equation in enumerate(card["equations"],1)]

    # H09's original sqrt(I)*beta is not used here. Its template projections do
    # apply once the signed beta/SE and the native sampling metric are defined.
    h09 = cards["H09"]
    signal_urls = [CORRELATIONS,h09["references"][0]["url"]]
    matched = [(r"a_j=D(\widehat\beta_j/s_j),\quad \Omega_j=(DV_jD)^{-1}",
                "按性状的有利方向标准化调整后效应，再用原生误差相关给各坐标加权。"),
               (h09["equations"][1],"给定模板的有符号投影。"),
               (h09["equations"][2],"总能量扣除全一模板能量后得到形状残差，比例仅在总能量为正时定义。"),
               (h09["equations"][3],"度量下两模板的平方对齐度。实际输出逐个与全一模板比较。")]
    formulas["matched_signal"] = [record(f"workflow.matched_signal.{i}",eq,meaning,
        {"D":"对角方向矩阵，越大越有利为 +1，越小越有利为 −1。","j, h":"同一携带模式。",
         "V_j":"该次原生拟合保存的共同或逐模式测量误差相关矩阵。","c, 1":"非零模板与全一共享模板。"},
        "效应除以本性状 SE 后无量纲，T、Q、能量比例与对齐度均无量纲。",
        "要求各目标性状都有调整后效应和正 SE，且 V 正定。使用原始调整效应，各组原生拟合分别计算。模板可重叠，其能量不可相加。本入口不校准显著性。",
        signal_urls,"exploration.py:matched_signal") for i,(eq,meaning) in enumerate(matched,1)]

    formulas["regional_annotation"] = [
        record("workflow.region.ld",r"r_{\ell j}^2=\frac{\{\sum_{i\in O}(x_{i\ell}-\bar x_\ell)(x_{ij}-\bar x_j)\}^2}{\sum_{i\in O}(x_{i\ell}-\bar x_\ell)^2\sum_{i\in O}(x_{ij}-\bar x_j)^2}",
            "同一序列、给定物理窗口内，将各标记与 lead 的未定相剂量作成对完整 Pearson 相关，再取平方。",
            {"O":"所选样本中两列都观测到的集合，两列均值均在 O 上计算。","x":"二倍体剂量。"},
            "r² 无量纲，pair_n 为材料数。","有效配对人数至少达到设定下限，两列均有变异。", [DOSAGE],"genomic_annotation.py:dosage_r2"),
        record("workflow.region.overlap",r"J_t=\{j:\operatorname{seq}_j=\operatorname{seq}_\ell,\ |p_j-p_\ell|\le w,\ r_{\ell j}^2\ge t\},\quad [L,U]=[\min_{j\in J_t}p_j,\max_{j\in J_t}p_j],\quad g\in G\iff \operatorname{seq}_g=\operatorname{seq}_\ell\ \land\ \exists[a,b]\in g:a\le U\land b\ge L",
            "LD 模式取达到阈值标记的最外坐标，中间可以有空档。固定区间模式直接使用指定端点。任一注释片段相交即可列入基因。",
            {"p,w,t":"标记位置、预设窗口半径、r² 阈值。","[a,b]":"同一基因记录的一个注释片段。"},
            "坐标和窗口使用 bp。内部采用从 1 开始的闭区间，BED [a,b) 转为 [a+1,b]。",
            "序列名必须精确匹配或使用显式别名，坐标系及参考组装须相容。重叠提供位置候选，不能确定因果基因。",
            [DOSAGE,GFF,BED],"genomic_annotation.py:analyze_region","genomic_annotation.py:parse_annotation")]

    subgroup_urls = ["https://numpy.org/doc/stable/reference/generated/numpy.linalg.svd.html",SOFT_THRESHOLD]
    forms = [(r"M_{gt}=(\bar y_{gt}-c_t)/s_t,\quad C_{gt}=M_{gt}-\bar M_{g\cdot}-\bar M_{\cdot t}+\bar M_{\cdot\cdot},\quad A=M-C",
              "先按各亚群×性状的有限观测求均值。默认以该性状全体观测均值和样本 SD 标准化，然后以亚群和性状等权双中心化。"),
             (r"C=U\operatorname{diag}(d_k)V^\top,\quad \lambda=f d_1,\quad \widetilde M_f=A+U\operatorname{diag}\{(d_k-\lambda)_+\}V^\top",
              "对每个指定阈值重建矩阵。输出包括保留能量与原矩阵上的重建均方误差，每个阈值分别报告。")]
    formulas["subgroup_signal"] = [record(f"workflow.subgroup_signal.{i}",eq,meaning,
        {"g,t":"亚群与性状。","c_t,s_t":"标准化时为性状均值及样本 SD，原单位模式下为 0 和 1。",
         "A,C":"加性基线与剩余交互矩阵。","d_k,f":"奇异值与用户声明的比例 0≤f≤1。"},
        "标准化矩阵、奇异值及能量比例无量纲。原单位模式要求各性状可比较，此时矩阵和奇异值保留共同表型单位，重建 MSE 为其平方。",
        "至少两个具名亚群、两个性状，且每个均值格有观测。标准化尺度须通过实现的 1e−12 检查。所有阈值均为描述性敏感性设置，未用留出数据择优。",
        subgroup_urls,"supplement_modules.py:_subgroup_signal") for i,(eq,meaning) in enumerate(forms,1)]

    return {ident:(rows,[{"url":url,"title":titles[url]} for url in dict.fromkeys(
            url for row in rows for url in row["reference_urls"])]) for ident,rows in formulas.items()}


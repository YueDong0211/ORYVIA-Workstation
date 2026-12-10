"""Exact attribution of one complete, matched subset-score table (workstation only).

v(S) measures the same outcome on the same evaluation samples for every subset S.
For prediction, generate outer held-out scores; keep folds, covariates, metric,
allele orientation and the training/tuning *procedure* fixed across subsets.
Arithmetic is exact for decimal and ratio strings; JSON floats already rounded
by the caller are interpreted through their shortest round-trip decimal string.
"""
from __future__ import annotations

from decimal import Decimal, localcontext
from fractions import Fraction
import re


METHOD_ID = "mobius_contributions"
REFERENCE = "https://doi.org/10.1287/moor.25.2.157.12225"
MAX_GROUPS = 12              # 2^12 supplied subsets, not a limit on genome size
MAX_SCORE_CELLS = 65536      # includes all submitted paired evaluation blocks
MAX_RATIONAL_BITS = 8192
_NUMBER = re.compile(r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?\Z")
_RATIO = re.compile(r"([+-]?\d+)/([+-]?\d+)\Z")
_META = ("trait", "evaluation_id", "fit_protocol", "score_name", "score_unit")
_ZERO = Fraction(0)


def _size(x):
    if max(x.numerator.bit_length(), x.denominator.bit_length()) > MAX_RATIONAL_BITS:
        raise ValueError("Exact result exceeds arithmetic budget; supply a justified common measurement precision.")
    return x


def _value(x):
    if type(x) not in (str, int, float):
        raise ValueError("Score must be a finite decimal or an integer ratio; missing is not zero.")
    s = str(x).strip()
    if not s or len(s) > 5000:
        raise ValueError("Numeric token is empty or too long.")
    ratio = _RATIO.fullmatch(s)
    if ratio:
        if any(len(part.lstrip("+-"))>2470 for part in ratio.groups()):
            raise ValueError("Integer ratio exceeds arithmetic budget.")
        n,d = map(int,ratio.groups())
        if not d:
            raise ValueError("Score denominator cannot be zero.")
        return _size(Fraction(n,d))
    if re.fullmatch(r"[+-]?\d+",s) and len(s.lstrip("+-"))<=2470:
        return _size(Fraction(int(s)))
    m = _NUMBER.fullmatch(s) if len(s)<=160 else None
    if not m or abs(int(m.group(1) or 0)) > 600:
        raise ValueError("Use finite decimal/e notation (absolute exponent <=600) or an integer ratio.")
    return _size(Fraction(s))


def _name(x):
    return isinstance(x,str) and x == x.strip() and 1 <= len(x) <= 240 and all(ord(c)>=32 for c in x)


def _display(x):
    with localcontext() as ctx:
        ctx.prec = 12
        return format(Decimal(x.numerator)/Decimal(x.denominator), ".6E") if x else "0.000000E+0"


def _frac(x):
    # No rounding in any machine-readable value carried to another module.
    return str(_size(x))


def _parts(v, count, orientation):
    base = v[0]
    m = [_size(orientation*(x-base)) for x in v]
    for j in range(count):
        bit = 1 << j
        for i in range(bit,len(m)):
            if i & bit:
                m[i] = _size(m[i]-m[i ^ bit])
    phi = [_ZERO]*count
    for i in range(1,len(m)):
        share = _size(m[i]/i.bit_count())
        for j in range(count):
            if i & (1<<j):
                phi[j] = _size(phi[j]+share)
    return m, phi


def _checked_sum(terms):
    out=_ZERO
    for term in terms:
        out=_size(out+term)
    return out


def _signed(parts):
    pos=_checked_sum(x for x in parts if x>0)
    neg=_checked_sum(-x for x in parts if x<0)
    gross=_size(pos+neg)
    return {"positive_mass":_frac(pos),"negative_mass":_frac(neg),"gross":_frac(gross),
            "net":_frac(pos-neg),"cancellation":_frac(2*min(pos,neg)/gross) if gross else None}


def _cancellation_by_order(partition, gross, pooled_terms, block_net_mass, net):
    """Two paths from the same weighted absolute contributions to the same signed net."""
    absolute_net = abs(net)
    pooled_mass = _checked_sum(abs(x) for x in pooled_terms)
    totals = []
    for order, intermediate in (("blocks_first", pooled_mass), ("terms_first", block_net_mass)):
        if not absolute_net <= intermediate <= gross:
            raise ArithmeticError("Signed contributions violate the triangle inequality.")
        first, second = gross - intermediate, intermediate - absolute_net
        totals.append({
            "partition": partition, "aggregation_order": order,
            "gross_exact": _frac(gross), "intermediate_mass_exact": _frac(intermediate),
            "net_exact": _frac(net), "first_cancellation_exact": _frac(first),
            "second_cancellation_exact": _frac(second),
            "first_fraction_exact": _frac(first/gross) if gross else None,
            "second_fraction_exact": _frac(second/gross) if gross else None,
            "total_fraction_exact": _frac((gross-absolute_net)/gross) if gross else None,
        })
    return totals


def example():
    return {"groups":["LD_A","LD_B"],"trait":"illustrative height","evaluation_id":"same held-out cohort",
        "fit_protocol":"same covariates, learner and training splits","common_evaluation_confirmed":True,
        "score_name":"mean squared prediction error","score_unit":"cm^2","higher_is_better":False,
        "rows":[{"subset":[],"score":10},{"subset":["LD_A"],"score":7},
                {"subset":["LD_B"],"score":9},{"subset":["LD_A","LD_B"],"score":8}]}


def from_predictions(data):
    """Score every submitted subset on the same observed, held-out materials.

    Each row of 'rows' contains subset and predictions {sample_id: predicted
    phenotype}; 'observations' contains id, value and optional block for each
    material. Each material has weight one. When blocks are present, compute
    block means and weight by the number of observations (the pooled loss).
    """
    obs=data.get("observations"); rows=data.get("rows"); groups=data.get("groups")
    if not isinstance(groups,list) or not 1<=len(groups)<=MAX_GROUPS:
        raise ValueError(f"Supply 1 to {MAX_GROUPS} distinct group names.")
    if not isinstance(rows,list) or len(rows)!=1<<len(groups):
        raise ValueError("Held-out prediction mode requires exactly one row for each subset.")
    if not isinstance(obs,list) or not obs or len(obs)*len(rows)>MAX_SCORE_CELLS:
        raise ValueError("Supply nonempty held-out observations within the matched prediction cell budget.")
    if data.get("heldout_predictions_confirmed") is not True:
        raise ValueError("Confirm that each prediction used a model fitted and tuned without the evaluation material.")
    metric=data.get("loss")
    unit=data.get("phenotype_unit")
    if metric not in ("squared_error","absolute_error") or not _name(unit):
        raise ValueError("Specify squared_error or absolute_error and the measured phenotype unit.")
    if any(k in data for k in ("block_weights","score_name","score_unit","higher_is_better")):
        raise ValueError("Predictions use the selected loss, its derived units, and one weight per material.")
    outcomes={}; members={}; blocks={}
    for record in obs:
        if not isinstance(record,dict) or not _name(record.get("id")):
            raise ValueError("Each held-out observation needs a material ID.")
        i=record["id"]
        if i in outcomes:
            raise ValueError("Repeated evaluation material ID: "+i)
        outcomes[i]=_value(record.get("value"))
        if "block" in record:
            if not _name(record["block"]):
                raise ValueError("Name each validation block explicitly.")
            members[i]=record["block"]
            blocks[record["block"]]=blocks.get(record["block"],0)+1
    if members and (len(members)!=len(outcomes) or len(blocks)<2):
        raise ValueError("If using blocks, assign every material to one of two or more named validation blocks.")
    result={**data,"higher_is_better":False,
            "score_name":"mean squared error" if metric=="squared_error" else "mean absolute error",
            "score_unit":"("+unit+")^2" if metric=="squared_error" else unit,"rows":[]}
    result.pop("observations")
    if members:
        result["block_weights"]=blocks
    for row in rows:
        if not isinstance(row,dict) or "score" in row or "block_scores" in row:
            raise ValueError("Submit predictions only; the selected loss defines the scores.")
        pred=row.get("predictions")
        if not isinstance(pred,dict) or pred.keys()!=outcomes.keys():
            raise ValueError("Every subset needs predictions for exactly the submitted held-out material IDs.")
        sums={}
        for i,truth in outcomes.items():
            err=_size(_value(pred[i])-truth)
            loss=_size(err**2) if metric=="squared_error" else abs(err)
            b=members.get(i)
            sums[b]=_size(sums.get(b,_ZERO)+loss)
        outrow={k:v for k,v in row.items() if k!="predictions"}
        if members:
            outrow["block_scores"]={b:_frac(sums[b]/n) for b,n in blocks.items()}
        else:
            outrow["score"]=_frac(sums[None]/len(outcomes))
        result["rows"].append(outrow)
    return result


def run(data, config=None):
    """Compute Möbius dividends, Shapley allocation and signed cancellation.

    Input may contain a score per subset, or block_scores keyed by the same
    held-out block IDs for all subsets. Paired block aggregation uses supplied
    positive block_weights or equal block weights, never a count guessed from
    the data. Report the weighted between-block variance, *not* a sampling SE.
    """
    if config:
        raise ValueError("This method uses only the declared evaluation protocol and scores in data.")
    if not isinstance(data,dict):
        raise ValueError("Supply one object with groups, evaluation details, and subset scores.")
    n_materials=None
    if "observations" in data:
        prepped=from_predictions(data)
        n_materials=len(data["observations"])
        data=prepped
    if any(not _name(data.get(k)) for k in _META):
        raise ValueError("Name the trait, common evaluation data, fitting protocol, score and units.")
    if data.get("common_evaluation_confirmed") is not True or type(data.get("higher_is_better")) is not bool:
        raise ValueError("Confirm matched evaluation and specify whether higher scores are better.")
    names=data.get("groups")
    if (not isinstance(names,list) or not (1<=len(names)<=MAX_GROUPS) or
            any(not _name(x) for x in names) or len(names)!=len(set(names))):
        raise ValueError(f"Supply 1 to {MAX_GROUPS} distinct locus/block names. The complete table has 2^k rows.")
    k=len(names); n=1<<k; index={name:1<<j for j,name in enumerate(names)}
    rows=data.get("rows")
    if not isinstance(rows,list) or len(rows)!=n or any(not isinstance(row,dict) for row in rows):
        raise ValueError(f"Expected all {n} subsets exactly once, including the empty subset.")
    rawblocks=rows[0].get("block_scores")
    blocked="block_scores" in rows[0]
    if blocked and (not isinstance(rawblocks,dict) or len(rawblocks)<2 or
                    len(rawblocks)*n>MAX_SCORE_CELLS or any(not _name(key) for key in rawblocks)):
        raise ValueError("Supply at least two named, matched blocks within the evaluation budget.")
    blocks=sorted(rawblocks) if blocked else []
    rawweights=data.get("block_weights")
    if rawweights is not None and (not blocked or not isinstance(rawweights,dict) or set(rawweights)!=set(blocks)):
        raise ValueError("Provide one positive weight for every named block.")
    weights=[_value(rawweights[b]) if rawweights is not None else Fraction(1) for b in blocks]
    if any(w<=0 for w in weights):
        raise ValueError("Block weights must be positive.")
    total_w=_checked_sum(weights)
    weights=[_size(w/total_w) for w in weights]
    scores=[None]*n; block_tables=[[_ZERO]*n for _ in blocks]
    for row in rows:
        for key in (*_META,"higher_is_better","common_evaluation_confirmed"):
            if key in row and (type(row[key]) is not type(data[key]) or row[key]!=data[key]):
                raise ValueError("Every subset must use the same "+key+".")
        subset=row.get("subset")
        if not isinstance(subset,list) or any(not isinstance(item,str) or item not in index for item in subset) or len(set(subset))!=len(subset):
            raise ValueError("Subset contains unknown or repeated group names.")
        mask=sum(index[item] for item in subset)
        if scores[mask] is not None:
            raise ValueError("Duplicate subset; absent subsets cannot be treated as zero.")
        if blocked:
            bs=row.get("block_scores")
            if not isinstance(bs,dict) or set(bs)!=set(blocks):
                raise ValueError("Every subset needs scores for exactly the same blocks.")
            vals=[_value(bs[b]) for b in blocks]
            score=_checked_sum(_size(w*x) for w,x in zip(weights,vals))
            if "score" in row and _value(row["score"])!=score:
                raise ValueError("Submitted score differs from the weighted paired-block mean.")
            for t,x in zip(block_tables,vals):
                t[mask]=x
        else:
            if "block_scores" in row:
                raise ValueError("Do not mix paired-block and pooled-score rows.")
            score=_value(row.get("score"))
        scores[mask]=score
    direction=1 if data["higher_is_better"] else -1
    dividends,shares=_parts(scores,k,direction)
    subset_rows=[{"subset":[name for j,name in enumerate(names) if mask & (1<<j)],
        "order":mask.bit_count(),"input_score":_frac(scores[mask]),"dividend":_frac(dividends[mask]),
        "dividend_display":_display(dividends[mask])} for mask in range(1,n)]
    attribution=[{"group":a,"shapley":_frac(x),"shapley_display":_display(x)} for a,x in zip(names,shares)]
    block_rows, decompositions = [], []
    if blocked:
        ds=[_ZERO]*n; ss=[_ZERO]*k
        dividend_mass = share_mass = block_net_mass = _ZERO
        for block,table,wt in zip(blocks,block_tables,weights):
            md,ms=_parts(table,k,direction)
            block_net = _size(direction*(table[-1]-table[0]))
            block_net_mass = _size(block_net_mass + wt*abs(block_net))
            dividend_mass = _size(dividend_mass + wt*_checked_sum(abs(x) for x in md[1:]))
            share_mass = _size(share_mass + wt*_checked_sum(abs(x) for x in ms))
            for group, value in zip(names, ms):
                block_rows.append({"block":block, "group":group, "block_weight_exact":_frac(wt),
                                   "shapley_exact":_frac(value), "shapley_display":_display(value)})
            for i in range(1,n):
                ds[i]=_size(ds[i]+wt*_size((md[i]-dividends[i])**2))
            for j in range(k):
                ss[j]=_size(ss[j]+wt*_size((ms[j]-shares[j])**2))
        for i,row in enumerate(subset_rows,1):
            row["between_block_variance"]=_frac(ds[i])
        for j,row in enumerate(attribution):
            row["between_block_variance"]=_frac(ss[j])
    net=_size(direction*(scores[-1]-scores[0]))
    if blocked:
        decompositions = _cancellation_by_order("subset_dividends", dividend_mass, dividends[1:], block_net_mass, net)
        decompositions += _cancellation_by_order("group_allocations", share_mass, shares, block_net_mass, net)
    if _checked_sum(dividends)!=net or _checked_sum(shares)!=net:
        raise ArithmeticError("Attribution does not reconstruct the full score contrast.")
    return {"schema":"oryvia.workstation.mobius_contributions.v1","method_id":METHOD_ID,
            "evaluation":{k:data[k] for k in (*_META,"higher_is_better","common_evaluation_confirmed")},
            "groups":list(names),"scoring_mode":"matched_predictions" if n_materials is not None else "supplied_scores",
            "n_evaluation_materials":n_materials,"baseline_score":_frac(scores[0]),"full_score":_frac(scores[-1]),
            "net_improvement":_frac(net),"subset_terms":subset_rows,"group_attribution":attribution,
            "term_cancellation":_signed(dividends[1:]),"group_cancellation":_signed(shares),
            "block_group_attribution":block_rows, "block_cancellation":decompositions,
            "block_weights":{b:_frac(w) for b,w in zip(blocks,weights)},
            "dispersion":"weighted descriptive variance across the matched blocks (squared score units)" if blocked else None,
            "interpretation":"Signed gains in the declared score. Shared LD and model refitting can redistribute contributions; a dividend does not establish biological epistasis.",
            "reference":REFERENCE}


def _workbench(payload, config):
    result=run(payload,config)
    terms=result.pop("subset_terms")
    groups=result.pop("group_attribution")
    block_tables = {name:result.pop(name) for name in ("block_group_attribution","block_cancellation")}
    return {"summary":{key:result[key] for key in ("baseline_score","full_score","net_improvement")},
            "tables":{"group_attribution":groups,"subset_terms":terms,
                      **{name:rows for name,rows in block_tables.items() if rows},
                      "cancellation":[{"partition":label,**result[key]} for label,key in (
                          ("subset dividends","term_cancellation"),("group allocations","group_cancellation"))]},
            "details":result}


WORKBENCH={METHOD_ID:{"title_zh":"多位点评分贡献与抵消","title_en":"Locus contributions and cancellation",
    "question":"同一批材料上，各位点组合贡献了多少预测增益？联合增益中有多少互相抵消？",
    "question_en":"How much of the gain in a common evaluation score is attributable to each group and to combinations?",
    "inputs":["groups: 1–12 loci or prespecified LD blocks","rows: score for every subset, including []",
        "trait, evaluation_id, fit_protocol, score_name, score_unit, higher_is_better, common_evaluation_confirmed",
        "optional: matched block_scores on each row; positive block_weights per block",
        "alternative: observations [{id,value,block?}], predictions keyed by ID for each subset, phenotype_unit, loss (squared_error or absolute_error), heldout_predictions_confirmed"],
    "scope":"S 是加入模型的位点或 LD 块，v(S) 是它们在同一批材料上的评分。分数越高越好时 s=1，损失越低越好时 s=−1。总贡献等于全模型与基线的有向分差。C 越接近 1，正负项抵消越强；全为零时 C 未定义。LD 和重复信息均可导致抵消，单凭此结果不能判定生物学上位性。匹配区块的方差只描述区块间差异。",
    "formula":r"u(S)=s[v(S)-v(\varnothing)],\quad d(S)=\sum_{T\subseteq S}(-1)^{|S|-|T|}u(T),\quad \phi_j=\sum_{S\ni j}d(S)/|S|,\quad C=1-|\sum d|/\sum|d|",
    "references":[{"title":"Grabisch, Marichal & Roubens (2000), Equivalent Representations of Set Functions","url":REFERENCE}],
    "example":{"payload":example(),"config":{}},"run":_workbench}}

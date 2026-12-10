"""Export slot-specific evidence from a freshly generated workstation SuSiE fit.

Only the local worker supplies the RDS path; imported results are not deserialized.
The fitted model is neither changed nor run again.
"""
from __future__ import annotations
import csv
import hashlib
import json
import math
from pathlib import Path
import subprocess
from platform_runtime import find_executable, r_environment, r_library_code, run_bounded
from historical_methods import _spreadsheet_cell


SOURCE = "https://stephenslab.github.io/susieR/reference/susie.html"
# All dimensions and labels refer to slots in the actual final native fit.
EXTRACT = r'''
oryvia_require("susieR");oryvia_require("jsonlite")
fit<-readRDS("fit.rds")
stopifnot(inherits(fit,"susie"),as.character(packageVersion("susieR"))=="0.14.2")
L<-nrow(fit$alpha)
stopifnot(length(fit$lbf)==L,length(fit$V)==L)
cat("\nORYVIA_SLOT_JSON=",jsonlite::toJSON(list(rows=lapply(seq_len(L),function(i){
  z<-fit$lbf[i]
  list(slot=i,id=paste0("L",i),log_bf=if(is.finite(z))unname(z) else NULL,
       bf_status=if(is.finite(z))"finite" else if(is.na(z))"unavailable" else if(z>0)"positive_infinity" else "negative_infinity",
       prior_variance=unname(fit$V[i]))
})),digits=NA,auto_unbox=TRUE,null="null"),sep="")
'''


def attach(dest, result, runtime_root):
    dest=Path(dest); root=Path(runtime_root).resolve(); work=dest/"native_susie"
    rds=work/"fit.rds"
    analysis=result["analysis"]
    if analysis.get("schema")=="oryvia.regional_gaussian_ss.result.v1":
        rows=analysis["component_slots"]
        origin={"field":"susie_suff_stat fit$lbf","statistics_sha256":analysis["statistics_sha256"]}
    else:
        exe=find_executable("Rscript","HAP_RSCRIPT","runtime/R/bin/Rscript.exe",root=root)
        if not exe or not rds.is_file() or rds.is_symlink():
            raise ValueError("The newly fitted native SuSiE object is required for slot evidence.")
        env=r_environment(root)
        script=work/"oryvia_slot_evidence.R"
        script.write_text(r_library_code(root)+EXTRACT,encoding="utf8")
        p=run_bounded([str(exe),"--vanilla",str(script)],cwd=work,
                      env=env,capture_output=True,text=True,encoding="utf8",errors="replace",timeout=90,
                      creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
        if p.returncode or "\nORYVIA_SLOT_JSON=" not in p.stdout:
            raise ValueError("Could not extract evidence from the fitted SuSiE object: "+p.stderr[-700:])
        rows=json.loads(p.stdout.rsplit("\nORYVIA_SLOT_JSON=",1)[1])["rows"]
        with rds.open("rb") as stream:
            origin={"field":"susie fit$lbf","fit_rds_sha256":hashlib.file_digest(stream,"sha256").hexdigest()}
    retained={x["set_id"]:x for x in analysis.get("credible_sets",[])}
    excluded={x["id"]:x for x in analysis.get("credible_set_exclusions",[])}
    if retained.keys() & excluded.keys() or not (retained.keys()|excluded.keys())<={r["id"] for r in rows}:
        raise ValueError("Credible-set labels and native SuSiE slots disagree.")
    table=[]
    for r in rows:
        sid=r["id"]; kept=retained.get(sid); dropped=excluded.get(sid)
        if kept: status="retained"
        elif dropped: status=dropped["reason"]
        elif r["prior_variance"]<=1e-9: status="inactive_native_prior"
        else: status="not_returned_after_native_set_selection"
        z=r["log_bf"]
        table.append({"component":sid,"log_bf":z,"log10_bf":z/math.log(10) if z is not None else None,
                      "bf_status":r["bf_status"],"fitted_prior_variance":r["prior_variance"],
                      "set_status":status,"requested_coverage":analysis["parameters"]["credible_mass"],
                      "attained_mass":(kept or dropped or {}).get("coverage"),
                      "minimum_abs_gls_correlation":kept["min_abs_corr"] if kept else None,
                      "purity_upper_bound":(dropped or {}).get("minimum_abs_correlation_upper_bound"),
                      "retained_groups":kept["groups"] if kept else [],"retained_set_size":kept["group_n"] if kept else 0})
    result["tables"]["component_evidence"]=table
    result["figures_data"]["available_tables"]=list(result["tables"])
    name="component_evidence.tsv"
    with (dest/name).open("w",encoding="utf8",newline="") as f:
        cols=list(table[0])
        writer=csv.writer(f,delimiter="\t",lineterminator="\n");writer.writerow(cols)
        writer.writerows([_spreadsheet_cell(r[k]) for k in cols] for r in table)
    result["analysis"]["component_evidence_origin"]={
        **origin, "log_base":"natural",
        "source":SOURCE,"scope":"One log Bayes factor per single-effect residual update at the fitted parameters. Do not multiply these as independent regional Bayes factors. Pip is reported separately for each retained genotype-column group.",
        "set_rule":"Native set selection, then reported GLS residual-contrast purity. A missing set or unavailable purity is not a zero Bayes factor."}
    result["files"]=sorted(set(result.get("files",[]))|{name})
    (dest/"result.json").write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False),encoding="utf8")
    return result

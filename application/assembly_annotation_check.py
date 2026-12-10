"""Measure terminal sequence anchors in already oriented CDSs of discordant named proteins."""
from collections import Counter, defaultdict
from itertools import combinations
import csv

# Descriptive sequence-complexity rules. They are not a test of orthology or an error probability.
MIN_ANCHOR_NT = 9
MIN_DISTINCT_TRIPLETS = 4
MAX_REPEAT_PERIOD = 6
ANCHOR_FIELDS = ("status", "nt", "start_a_0based", "start_b_0based", "offset_mod3_b_minus_a")


def _longest_anchored(source, target, end):
    low, high = 0, min(len(source), len(target))
    while low < high:
        size = (low + high + 1) // 2
        word = source[-size:] if end else source[:size]
        if word in target:
            low = size
        else:
            high = size - 1
    if not low:
        return ""
    return source[-low:] if end else source[:low]


def _informative(word):
    length = len(word)
    if length < MIN_ANCHOR_NT:
        return "too_short"
    if 5*max(Counter(word).values()) >= 4*length:
        return "low_complexity"
    if len({word[i:i+3] for i in range(length-2)}) < MIN_DISTINCT_TRIPLETS:
        return "low_complexity"
    if any(word[period:] == word[:-period] for period in range(1, min(length//2, MAX_REPEAT_PERIOD)+1)):
        return "low_complexity"
    return "unique"


def _end_anchor(a, b, end):
    words = {_longest_anchored(a,b,end), _longest_anchored(b,a,end)}
    size = max(map(len,words))
    if size == 0:
        return {"status":"no_shared_end_anchor","nt":0}
    longest = {word for word in words if len(word) == size}
    if len(longest) != 1:
        return {"status":"competing_longest_anchors","nt":size}
    word = longest.pop()
    i,j = a.index(word),b.index(word)
    if a.find(word,i+1) >= 0 or b.find(word,j+1) >= 0:
        return {"status":"nonunique_longest_anchor","nt":size}
    status = _informative(word)
    if status != "unique":
        return {"status":status,"nt":size}
    return {"status":"unique","nt":size,"start_a_0based":i,"start_b_0based":j,
            "offset_mod3_b_minus_a":(j-i)%3}


def compare_cds(a,b):
    """Compare exact matches in 5′→3′ coding orientation, with zero-based nucleotide offsets."""
    a,b = (a or "").upper(),(b or "").upper()
    result={"cds_a_nt":len(a) or None,"cds_b_nt":len(b) or None}
    if not a or not b:
        return {**result,"evidence":"complete_cds_unavailable"}
    if set(a+b)-set("ACGT"):
        return {**result,"evidence":"ambiguous_base"}
    left,right = _end_anchor(a,b,False),_end_anchor(a,b,True)
    for side,anchor in (("left",left),("right",right)):
        result.update({f"{side}_{k}":v for k,v in anchor.items()})
    valid = [anchor for anchor in (left,right) if anchor["status"]=="unique"]
    longest = max(x["nt"] for x in (left,right))
    result.update(anchored_match_nt=longest,fraction_a=longest/len(a),fraction_b=longest/len(b),
                  fraction_shorter_cds=longest/min(len(a),len(b)))
    if not valid:
        strongest = {x["status"] for x in (left,right) if x["nt"]==longest}
        result["evidence"] = strongest.pop() if len(strongest)==1 else "no_informative_unique_anchor"
        return result
    # A single global landmark has no meaningful coordinates when equal-length best
    # landmarks occur at different positions. Per-end coordinates remain available.
    winners=[x for x in valid if x["nt"]==longest]
    positions={(x["start_a_0based"],x["start_b_0based"]) for x in winners}
    if len(positions)==1 and all(x["status"]=="unique" for x in (left,right) if x["nt"]==longest):
        i,j=positions.pop()
        result.update(start_a_0based=i,start_b_0based=j,offset_mod3_b_minus_a=(j-i)%3,
                      full_codons_a=(i+longest)//3-(i+2)//3,full_codons_b=(j+longest)//3-(j+2)//3)
    if len(valid)==1:
        return {**result,"evidence":"unique_single_anchor"}
    i,j = left["start_a_0based"],left["start_b_0based"]
    k,l = right["start_a_0based"],right["start_b_0based"]
    if i>k or j>l:
        return {**result,"evidence":"noncollinear_terminal_anchors"}
    if i+left["nt"]>k or j+left["nt"]>l:
        return {**result,"evidence":"same_or_overlapping_anchors"}
    change=(right["offset_mod3_b_minus_a"]-left["offset_mod3_b_minus_a"])%3
    return {**result,"evidence":"two_disjoint_collinear_anchors","net_phase_change_mod3":change}


def export_disagreements(dest,records,taxa):
    grouped=defaultdict(lambda:defaultdict(list))
    for rec in records:
        assembly=rec["species_id"]
        symbol=(rec.get("gene_symbol") or "").strip()
        if symbol and taxa.get(assembly):
            grouped[taxa[assembly],symbol][assembly].append(rec)
    matched=set()
    with (dest/"reciprocal_protein_pairs.tsv").open(encoding="utf8",newline="") as stream:
        for hit in csv.DictReader(stream,delimiter="\t"):
            matched.add(tuple(sorted(((hit["assembly_a"],hit["gene_a"],hit["protein_a"]),
                                      (hit["assembly_b"],hit["gene_b"],hit["protein_b"])))))
    name="unmatched_named_cds.tsv"
    fields=["species","annotation_name","assembly_a","gene_a","protein_a","assembly_b","gene_b","protein_b",
            "cds_a_nt","cds_b_nt","anchored_match_nt","fraction_shorter_cds","fraction_a","fraction_b",
            "start_a_0based","start_b_0based","full_codons_a","full_codons_b","offset_mod3_b_minus_a",
            *(f"{side}_{key}" for side in ("left","right") for key in ANCHOR_FIELDS),
            "net_phase_change_mod3","evidence"]
    counts=Counter()
    with (dest/name).open("w",encoding="utf8",newline="") as stream:
        writer=csv.DictWriter(stream,delimiter="\t",fieldnames=fields)
        writer.writeheader()
        for (species,symbol),samples in sorted(grouped.items()):
            single=sorted(a for a,copies in samples.items() if len(copies)==1)
            for a,b in combinations(single,2):
                x,y=samples[a][0],samples[b][0]
                ix=(a,x["gene_id"],x["protein_id"]);iy=(b,y["gene_id"],y["protein_id"])
                if (ix,iy) in matched:
                    continue
                # prepare_assembly retains nucleotide sequence only for complete,
                # oriented CDSs with confirmed boundaries and matching translation.
                values=compare_cds(x.get("cds"),y.get("cds"))
                writer.writerow(dict(species=species,annotation_name=symbol,assembly_a=ix[0],gene_a=ix[1],
                                     protein_a=ix[2],assembly_b=iy[0],gene_b=iy[1],protein_b=iy[2],**values))
                counts[values["evidence"]]+=1
    if not counts:
        (dest/name).unlink()
    return {"pairs_reviewed":sum(counts.values()),"evidence_counts":dict(counts),"file":name if counts else None,
            "min_anchor_nt":MIN_ANCHOR_NT,"min_distinct_triplets":MIN_DISTINCT_TRIPLETS,
            "dominant_base_rejection_fraction":0.8,"max_periodic_repeat_unit_nt":MAX_REPEAT_PERIOD,
            "scope":"observed_sequence_coordinates_in_supplied_oriented_cds"}


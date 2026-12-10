"""Fixed-tree Brownian smoothing, independent continuous traits with known error.

Messages are one-dimensional normal likelihoods. None is the identity likelihood.
One upward and one downward pass produce all leave-one-tip predictions.
"""
import math
from decimal import Decimal, localcontext
from ordered_signal_workbench import fields, name
from regional_signal_contrasts import rat


Z = Decimal(0)
O = Decimal(1)


def number(x, nonnegative=False):
    f = rat(x)
    d = as_decimal(f)
    if nonnegative and d < 0:
        raise ValueError("A branch length, variance or diffusion rate cannot be negative.")
    return d


def as_decimal(f):
    return Decimal(f.numerator) / Decimal(f.denominator)


def emit(x):
    if x is None:
        return None
    if not x:
        return 0.0
    n = float(x)
    return n if math.isfinite(n) and n != 0 else format(x, '.32E')


def combine(a, b):
    if a is None:
        return b
    if b is None:
        return a
    m, v = a
    n, w = b
    if v == 0 and w == 0:
        if m != n:
            raise ValueError("Incompatible exact observations or fixed prior on a zero-variance path.")
        return a
    if not v:
        return a
    if not w:
        return b
    return (m*w+n*v)/(v+w), v*w/(v+w)


def topology(data):
    root = name(data['root'])
    edges = data['branches']
    if not isinstance(edges, list) or not 1 <= len(edges) <= 4999:
        raise ValueError("Supply a fixed rooted tree with 1–4999 branches.")
    parent, kids, length = {}, {root: []}, {}
    for e in edges:
        fields(e, ('parent','child','length'))
        p, c = name(e['parent']), name(e['child'])
        if c == root or c in parent or c == p:
            raise ValueError("Each nonroot node must have one parent; the root cannot have a parent.")
        parent[c] = p
        kids.setdefault(p, []).append(c)
        kids.setdefault(c, [])
        length[c] = number(e['length'], True)
    for v in kids.values():
        v.sort()
    order = [root]
    for n in order:
        order.extend(kids[n])
    if len(order) != len(kids):
        raise ValueError("All nodes must be reachable from the named root; detached cycles are invalid.")
    return root, kids, length, order


def run(data, config):
    fields(config, ('mode','fixed_tree_confirmed','independent_errors_confirmed','trait_model'))
    if (config['mode'] != 'phylogenetic_signal' or config['fixed_tree_confirmed'] is not True
            or config['independent_errors_confirmed'] is not True or config['trait_model'] != 'independent'):
        raise ValueError("Confirm a fixed rooted tree and independent tip errors; this mode fits each trait separately.")
    fields(data, ('root','tree_id','branch_unit','branches','traits','measurements'))
    name(data['tree_id'])
    name(data['branch_unit'])
    with localcontext() as ctx:
        ctx.prec = 80
        ctx.Emax, ctx.Emin = 999999999, -999999999
        root, kids, length, order = topology(data)
        tips = {n for n in order if not kids[n]}
        traits = data['traits']
        if (not isinstance(traits, list) or not 1 <= len(traits) <= 32
                or len(traits)*len(order) > 20000):
            raise ValueError("Use 1–32 continuous traits and at most 20,000 node–trait pairs per run.")
        validated, ids = [], set()
        for t in traits:
            fields(t, ('id','unit','root_mean','root_variance','diffusion_rate'))
            tid, unit = name(t['id']), name(t['unit'])
            if tid in ids:
                raise ValueError("Trait IDs must be unique.")
            ids.add(tid)
            validated.append((tid, unit, rat(t['root_mean']),
                              number(t['root_variance'], True), number(t['diffusion_rate'], True)))
        rows = data['measurements']
        if not isinstance(rows, list) or len(rows) != len(tips):
            raise ValueError("Supply exactly one row per tip, with paired nulls for missing measurements.")
        obs = {}
        for r in rows:
            fields(r, ('tip','values','variances'))
            n = name(r['tip'])
            if n not in tips or n in obs:
                raise ValueError("Each named terminal taxon must occur exactly once.")
            a, b = r['values'], r['variances']
            if not all(isinstance(x,list) and len(x) == len(traits) for x in (a,b)):
                raise ValueError("Values and variances must follow the declared trait order.")
            obs[n] = []
            for y, v in zip(a,b):
                if (y is None) != (v is None):
                    raise ValueError("Missing values and their measurement variances must both be null.")
                obs[n].append(None if y is None else (rat(y), number(v, True)))
        states, branches, loo, traits_used = [], [], [], []
        for j, t in enumerate(validated):
            levels = [t[2]]+[v[j][0] for v in obs.values() if v[j] is not None]
            # Retain headroom for the absolute level and rational differences in this trait.
            nb=max(x.numerator.bit_length() for x in levels)
            db=max(x.denominator.bit_length() for x in levels)
            with localcontext() as trait_ctx:
                trait_ctx.prec=max(ctx.prec, (nb+2*db)*30103//100000+36)
                count = fit_trait(j, t, root, kids, length, order, obs, states, branches, loo)
            traits_used.append(dict(trait=t[0], root_prior_mean_exact=str(t[2]), observed_tips=count,
                                    status='estimated' if count else 'prior_only'))
        total = sum(r['observed_tips'] for r in traits_used)
        return dict(execution_status='complete' if all(r['observed_tips'] for r in traits_used) else 'partial',
                    summary=dict(mode='phylogenetic_signal',tree_id=data['tree_id'],root=root,
                                 branch_unit=data['branch_unit'],nodes=len(order),tips=len(tips),
                                 traits=len(traits),observed_tip_traits=total,
                                 missing_tip_traits=len(tips)*len(traits)-total,trait_model='independent',
                                 scope='Conditional on this tree, root prior and fixed variance rates. Root leave-one-tip shifts and precision gains are not additive ancestry shares or evidence of adaptation.'),
                    tables=dict(tree_trait_coverage=traits_used,tree_states=states,
                                tree_branches=branches,tree_tip_loo=loo))


def fit_trait(j, t, root, kids, length, order, obs, states, branches, loo):
    tid, unit, exact_center, v0, q = t
    m0 = as_decimal(exact_center)
    def location(offset):
        x=m0+offset
        # Preserve offsets that disappear against a large baseline in binary64.
        if x and abs(x.adjusted())>15 and (x != Decimal(str(emit(x))) or
                (m0 and offset and m0.adjusted()-offset.adjusted()>14)):
            return format(x.normalize(),'E')
        return emit(x)
    local, sub, msg, delta = {}, {}, {}, {n: q*l for n,l in length.items()}
    # Check deterministic equalities in the exact input domain, before any rounding.
    component, fixed = {root:root}, {root:exact_center} if not v0 else {}
    for n in order:
        for c in kids[n]:
            component[c] = component[n] if not delta[c] else c
    for n, row in obs.items():
        if row[j] is not None:
            y, r = row[j]
            if not r:
                f = component[n]
                if f in fixed and fixed[f] != y:
                    raise ValueError("Incompatible exact observations or fixed prior on a zero-variance path.")
                fixed[f] = y
            local[n] = (as_decimal(y-exact_center), r)
    for n in reversed(order):
        a = local.get(n)
        for c in kids[n]:
            a = combine(a, msg[c])
        sub[n] = a
        if n != root:
            msg[n] = None if a is None else (a[0], a[1]+delta[n])
    outside, slope = {root:(Z,v0)}, {root:O}
    root_outmean, root_condvar = {root:Z}, {root:Z}
    _, root_var = combine(outside[root], sub[root])
    for n in order:
        post = combine(outside[n], sub[n])
        states.append(dict(trait=tid,unit=unit,node=n,posterior_mean=location(post[0]),
                           posterior_offset_from_root_prior=emit(post[0]),
                           posterior_variance=emit(post[1]),status='estimated' if local else 'prior_only'))
        if not kids[n]:
            a, p = outside[n]
            shift = reduction = Z
            forecast_var = residual = zscore = measurement_precision = None
            status = 'missing'
            if n in local:
                y, r = local[n]
                forecast_var, residual = p+r, y-a
                if forecast_var:
                    zscore = residual/forecast_var.sqrt()
                    k = slope[n]*p/forecast_var
                    shift, reduction = k*residual, k*(slope[n]*p)
                    status = 'observed'
                else:
                    status = 'exactly_predicted'
                if r:
                    measurement_precision = O/r
            # Compute exclusion directly, never subtract a potentially huge outlier.
            without_var = root_condvar[n]+slope[n]*slope[n]*p
            gain = reduction/(root_var*without_var) if root_var and without_var else None
            precision_status = ('finite' if gain is not None else
                                'unbounded_gain' if reduction else 'already_exact')
            loo.append(dict(trait=tid,unit=unit,tip=n,status=status,
                            loo_latent_mean=location(a),loo_latent_variance=emit(p),
                            loo_latent_offset_from_root_prior=emit(a),
                            loo_measurement_variance=emit(forecast_var),residual=emit(residual),
                            standardized_residual=emit(zscore),measurement_precision=emit(measurement_precision),
                            measurement_exact=(n in local and local[n][1]==0),
                            root_mean_without_tip=location(root_outmean[n]),
                            root_offset_without_tip=emit(root_outmean[n]),
                            root_variance_without_tip=emit(without_var),
                            root_mean_shift_if_included=emit(shift),
                            root_variance_reduction_if_included=emit(reduction),
                            root_precision_gain_if_included=emit(gain),root_precision_status=precision_status))
            continue
        cs = kids[n]
        suffix = [None]*(len(cs)+1)
        for i in range(len(cs)-1,-1,-1):
            suffix[i] = combine(msg[cs[i]], suffix[i+1])
        pre = outside[n]
        for i, c in enumerate(cs):
            ap, u = combine(pre, suffix[i+1])
            d = delta[c]
            p = u+d
            outside[c] = (ap,p)
            slope[c] = slope[n]*u/p if p else Z
            root_outmean[c] = root_outmean[n] + slope[n]*(ap-outside[n][0])
            root_condvar[c] = root_condvar[n] + (slope[n]*slope[n]*u*d/p if p else Z)
            if sub[c] is None:
                dm, dv, cov = Z, d, u
            else:
                ms, v = sub[c]
                total = p+v
                if total:
                    dm, dv, cov = d*(ms-ap)/total, d*(u+v)/total, u*v/total
                else:
                    dm = dv = cov = Z
            branches.append(dict(trait=tid,unit=unit,parent=n,child=c,length=emit(length[c]),
                                 prior_increment_variance=emit(d),increment_mean=emit(dm),
                                 increment_variance=emit(dv),parent_child_covariance=emit(cov)))
            pre = combine(pre, msg[c])
    return len(local)

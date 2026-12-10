"""Variance of material means measured by multiple independent counting assays."""
from collections import defaultdict
from decimal import Decimal, localcontext
from itertools import combinations
from math import comb
import re

from workstation_repeatability import _label


METRICS = ('observed_variance', 'binomial_mean_variance', 'empirical_mean_variance',
           'binomial_adjusted_variance', 'empirical_adjusted_variance')
# Worksheet requests use 8-MiB JSON. Bound the quadratic number of output rows separately.
MAX_GROUP_ROWS = 50000


def _ordered(values, name, minimum):
    if not isinstance(values, list) or len(values) < minimum:
        raise ValueError(f'{name} requires at least {minimum} explicitly named entries.')
    names = [_label(value, name) for value in values]
    if len(names) != len(set(names)):
        raise ValueError(f'Duplicate identifier in {name}.')
    return names


def _count(value, name):
    if type(value) is int and 0 <= value <= 2**53-1:
        return value
    if isinstance(value, str) and re.fullmatch(r'(?:0|[1-9][0-9]{0,17})', value, flags=re.ASCII):
        return int(value)
    raise ValueError(f'{name} must be a nonnegative exact count. Quote integers above 2^53−1 (up to 18 decimal digits).')


def _mean(values):
    return sum(values, Decimal(0))/len(values)


def _variance(values):
    if len(values) < 2:
        return None
    centered = [x-values[0] for x in values]
    avg = _mean(centered)
    return sum((x-avg)**2 for x in centered)/(len(values)-1)


def _numeric(value):
    return float(value) if value is not None else None


def _material(row, ident, group, population, scale, conditional):
    if set(row)-{'id', 'group', 'population', 'planned_replicates', 'replicates'}:
        raise ValueError(f'{ident}: unexpected material fields.')
    plan = _ordered(row.get('planned_replicates'), f'{ident} planned_replicates', 2)
    measured = row.get('replicates')
    if not isinstance(measured, list):
        raise ValueError(f'{ident}: supply a list of replicate measurements; use [] for all missing.')
    expected, seen, observed, count_noise = set(plan), set(), {}, {}
    single, empty = [], []
    for plate in measured:
        if not isinstance(plate, dict) or set(plate) != {'id','successes','total'}:
            raise ValueError(f'{ident}: each replicate requires id, successes and total, with null for unmeasured counts.')
        label = _label(plate['id'], f'{ident} replicate ID')
        name = f'{ident}/{label}'
        if label in seen or label not in expected:
            raise ValueError(f'{name}: duplicate or unplanned replicate.')
        seen.add(label)
        k = None if plate['successes'] is None else _count(plate['successes'],name+' successes')
        n = None if plate['total'] is None else _count(plate['total'],name+' total')
        if k is not None and n is not None and k > n:
            raise ValueError(f'{name}: successes exceed total.')
        if n == 0:
            empty.append(label)
        if k is None or not n:
            continue
        observed[label] = scale*k/n
        if n == 1:
            single.append(label)
        elif conditional:
            count_noise[label] = scale**2*(k*(n-k))/(n*n*(n-1))
    missing = [label for label in plan if label not in observed]
    result = dict(id=ident, group=group, population=population, planned=len(plan), measured=len(observed),
                  missing_replicates=missing, zero_total_replicates=empty, one_trial_replicates=single,
                  status='incomplete_plan' if missing else 'complete',
                  observed_mean=None, binomial_mean_variance=None, empirical_mean_variance=None)
    if not missing:
        vals = [observed[x] for x in plan]
        m = len(plan)
        result['observed_mean'] = _mean(vals)
        result['empirical_mean_variance'] = _variance(vals)/m
        if conditional and not single:
            result['binomial_mean_variance'] = sum(count_noise.values())/m**2
    return result


def _group(pop, group, members, conditional):
    complete = [r for r in members if r['status'] == 'complete']
    n = len(complete)
    obs = _variance([r['observed_mean'] for r in complete])
    emp = _mean([r['empirical_mean_variance'] for r in complete]) if n else None
    bins = [r['binomial_mean_variance'] for r in complete]
    cnt = _mean(bins) if conditional and n and all(v is not None for v in bins) else None
    eligible = sum(v is not None for v in bins)
    return dict(population=pop, group=group, n_submitted=len(members), n_complete=n,
                n_incomplete=len(members)-n, n_binomial_estimable=eligible if conditional else None,
                status='estimated' if n >= 2 else 'fewer_than_two_complete_materials',
                binomial_status=('assumption_not_selected' if not conditional else
                                 'no_complete_materials' if not n else
                                 'one_or_more_complete_materials_have_a_single_trial_replicate' if cnt is None else 'estimated'),
                observed_variance=obs, binomial_mean_variance=cnt, empirical_mean_variance=emp,
                binomial_adjusted_variance=obs-cnt if obs is not None and cnt is not None else None,
                empirical_adjusted_variance=obs-emp if obs is not None else None)


def _emit(row):
    return {k:(_numeric(v) if isinstance(v,Decimal) else v) for k,v in row.items()}


def run(payload, config):
    if not isinstance(config,dict) or set(config) != {'mode','conditional_binomial'} or type(config['conditional_binomial']) is not bool or config['mode']!='binomial_replicates':
        raise ValueError('Choose mode=binomial_replicates and explicitly set conditional_binomial to true or false.')
    if not isinstance(payload,dict) or set(payload)-{'trait','unit','group_order','population_order','observations'}:
        raise ValueError('Supply trait, unit, group_order, observations and optional population_order for replicate counts.')
    trait=_label(payload.get('trait'),'trait')
    unit=payload.get('unit')
    if unit not in ('percent','proportion'):
        raise ValueError('Choose percent or proportion for the scale of the output.')
    scale=Decimal(100 if unit=='percent' else 1)
    groups=_ordered(payload.get('group_order'),'group_order',1)
    group_set=set(groups)
    rows=payload.get('observations')
    if not isinstance(rows,list) or not rows or any(not isinstance(r,dict) for r in rows):
        raise ValueError('Supply one material per observation, with its planned and measured replicates.')
    if len({'population' in r for r in rows})!=1:
        raise ValueError('Supply population for every material or omit it consistently.')
    populations=[_label(r.get('population','all'),'population') for r in rows]
    order=(_ordered(payload['population_order'],'population_order',1) if 'population_order' in payload else list(dict.fromkeys(populations)))
    if not set(populations)<=set(order):
        raise ValueError('A material belongs to a population outside population_order.')
    if len(order)*(len(groups)+comb(len(groups),2))>MAX_GROUP_ROWS:
        raise ValueError('This population-by-group contrast plan exceeds 50,000 output rows.')
    units, seen, cells = [], set(), defaultdict(list)
    assumption=config['conditional_binomial']
    with localcontext() as context:
        context.prec=90
        for row,pop in zip(rows,populations):
            ident=_label(row.get('id'),'material ID'); group=_label(row.get('group'),'group')
            if ident in seen or group not in group_set:
                raise ValueError(f'{ident}: material IDs must be unique and groups must be declared in group_order.')
            seen.add(ident)
            item=_material(row,ident,group,pop,scale,assumption)
            cells[pop,group].append(item);units.append(item)
        group_rows=[]; contrasts=[]
        for pop in order:
            local={g:_group(pop,g,cells[pop,g],assumption) for g in groups}
            group_rows.extend(local.values())
            for a,b in combinations(groups,2):
                x,y=local[a],local[b]
                ready=min(x['n_complete'],y['n_complete'])>=2
                entry=dict(population=pop,group_a=a,group_b=b,n_a=x['n_complete'],n_b=y['n_complete'],
                           status='estimated' if ready else 'fewer_than_two_complete_materials_in_a_group')
                for k in METRICS:
                    entry['difference_'+k]=y[k]-x[k] if ready and x[k] is not None and y[k] is not None else None
                contrasts.append(entry)
    indices=[]
    if any(r['observed_mean'] is not None for r in units):indices.extend([10,12])
    if any(r['binomial_mean_variance'] is not None for r in units):indices.append(11)
    if any(r['empirical_adjusted_variance'] is not None for r in group_rows):indices.append(13)
    if any(r['binomial_adjusted_variance'] is not None for r in group_rows):indices.append(14)
    if any(r['difference_observed_variance'] is not None for r in contrasts):indices.append(15)
    partial=(any(r['status']!='complete' for r in units) or any(r['status']!='estimated' or
             (assumption and r['binomial_status']!='estimated') for r in group_rows))
    return dict(execution_status='partial' if partial else 'complete',applied_formula_indices=sorted(indices),
                summary=dict(mode='binomial_replicates',trait=trait,unit=unit,
                             squared_unit='percentage_points_squared' if unit=='percent' else 'proportion_squared',
                             submitted_materials=len(units),complete_materials=sum(r['status']=='complete' for r in units),
                             conditional_binomial=assumption,contrast_order='group_b_minus_group_a',
                             replicate_weighting='Equal weights within each prespecified plan; equal weights across complete materials.',
                             inference='Signed descriptive estimates. No confidence intervals or direction claims are inherited from paired-variance or bounded-observation analyses.',
                             assumptions='Counting-noise subtraction requires conditionally independent binomial trials and independent replicate counting errors given their denominators and true probabilities. The empirical term also reflects biological and assay differences between replicate measurements. Shared batch biases or related materials cannot be separated by this decomposition.'),
                tables={'replicate_noise_groups':list(map(_emit,group_rows)),
                        'replicate_noise_contrasts':list(map(_emit,contrasts)),
                        'replicate_noise_materials':list(map(_emit,units))})


"""Equations exposed by the workstation catalogue and optional distribution-shift calculations."""
OT='https://arxiv.org/abs/1803.00567'
CUTURI='https://arxiv.org/abs/1306.0895'
FEYDY='https://proceedings.mlr.press/v89/feydy19a.html'
SCHMITZER='https://arxiv.org/abs/1610.06519'
REFERENCES=[
    dict(id='PeyreCuturi2019',title='Peyré & Cuturi. Computational Optimal Transport.',url=OT,supports='Transport primal, dual and Lipschitz bounds.'),
    dict(id='Cuturi2013',title='Cuturi. Sinkhorn distances.',url=CUTURI,supports='Entropy-regularized transport and matrix scaling.'),
    dict(id='Schmitzer2019',title='Schmitzer. Stabilized sparse scaling algorithms for entropy regularized transport problems.',url=SCHMITZER,supports='Log-domain numerical stabilization.'),
    dict(id='Feydy2019',title='Feydy et al. Interpolating between optimal transport and MMD using Sinkhorn divergences.',url=FEYDY,supports='Self-cost subtraction and kernel-dependent interpretation.')]


def formula(key,latex,meaning,symbols,units,assumptions,anchors,refs):
    return dict(id='shift.'+key,latex=latex,meaning=meaning,symbols=symbols,units=units,
                assumptions=assumptions,source_anchors=anchors,reference_urls=refs)


FORMULAS=[
    formula('transport',r'C_0=\min_{\pi\ge0}\sum_{(i,j)\in E}\pi_{ij}d_{ij},\quad\pi\mathbf1=a,\quad\pi^\top\mathbf1=b',
        'Minimum transport cost on the declared edges. This is empirical Wasserstein-1 for unrestricted pairs on a common metric.',
        {'a,b':'Independently normalized reference and comparison masses','d':'Manhattan or Chebyshev distance on declared feature scales',
         'E':'Allowed support pairs','pi':'Coupling, zero outside E'},'Declared distance unit.',
        ['Both populations share positive named feature scales. Each has positive total mass.'],
        ['workstation_population_transport.py:analyze','workstation_population_transport.py:mincost'],[OT]),
    formula('transport_dual',r'C_0=\max_{u_i+v_j\le d_{ij}}\{a^\top u+b^\top v\}',
        'Exact feasible marginals, dual inequalities and equality of primal and dual values certify the linear optimum.',
        {'u,v':'Dual potentials on the two sets of supports','d':'Cost on each allowed edge','a,b':'Group probability masses'},
        'Potentials and cost share the declared distance unit.',['The declared marginal constraints admit a coupling.'],
        ['workstation_population_transport.py:mincost','workstation_population_transport.py:analyze'],[OT]),
    formula('transport_bound',r'|\mathbb E_bm-\mathbb E_am|\le L\sum_{ij}\pi_{ij}d_{ij},\qquad |\mathbb E_bm-\mathbb E_am|\le L C_0',
        'Bound the empirical feature-composition contribution for a shared conditional mean or a frozen predictor’s shared conditional loss.',
        {'m':'Conditional mean common to both populations','L':'External maximum slope on the same common metric',
         'a,b':'Empirical group masses','C_0':'Exact minimum feasible transport cost'},'Outcome or loss units.',
        ['Prior Lipschitz constant and common conditional mean throughout the relevant support. This bound is not a sampling interval.'],
        ['workstation_population_transport.py:design','workstation_population_transport.py:analyze'],[OT]),
    formula('transport_entropy',r'F_\epsilon(\pi)=\langle\pi,d\rangle+\epsilon\sum_{\pi_{ij}>0}\pi_{ij}\log\{\pi_{ij}/(a_i b_j)\},\quad T_\epsilon=\min_{\pi\in\mathcal U_E(a,b)} F_\epsilon(\pi)',
        'Raw cost and KL penalty determine the entropic objective. Prior product mass includes both marginals.',
        {'epsilon':'Positive declared smoothing parameter with documented source','U_E':'Couplings with prescribed margins and allowed support',
         'pi':'Feasible joint probability distribution','a_i b_j':'Probability mass under independent pairing'},'F and epsilon use the distance unit; KL uses natural logs.',
        ['Normalize masses within groups; remove zero-mass rows and columns. Forbidden and forced-zero entries carry zero primal mass.'],
        ['workstation_entropic_transport.py:solve','workstation_entropic_transport.py:certify'],[CUTURI,SCHMITZER]),
    formula('transport_entropy_dual',r'G_\epsilon(f,g)=a^\top f+b^\top g+\epsilon-\epsilon\!\sum_{(i,j)\in E_*}a_i b_j\,e^{(f_i+g_j-d_{ij})/\epsilon},\quad G_\epsilon\le T_\epsilon\le F_\epsilon(\widetilde\pi)',
        'Primal upper bound from an exactly feasible plan and dual lower bound on its equivalent support face.',
        {'E_*':'Allowed edges present in at least one feasible plan; forced zeros proved by the residual graph',
         'f,g':'Potentials on the distance scale','tilde pi':'Feasible repaired coupling','G':'Dual objective, with constant epsilon from the entire product measure'},
        'Bounds and gap in the distance unit.',['Exactly feasible marginals; outward-rounded objective brackets.'],
        ['workstation_entropic_transport.py:feasible_support','workstation_entropic_transport.py:feasible_plan','workstation_entropic_transport.py:certify'],[CUTURI,OT]),
    formula('transport_entropy_bias',r'0\le\langle\widetilde\pi,d\rangle-C_0\le\epsilon\min\{H(a),H(b)\}+\gamma,\quad\gamma=F_\epsilon(\widetilde\pi)-G_\epsilon',
        'Entropy bounds the regularization bias. The feasible primal–dual gap bounds optimization error.',
        {'H':'Shannon entropy using natural logarithms','epsilon':'Regularization scale','gamma':'Outward upper bound on optimization gap','C_0':'Unregularized optimum on identical support'},
        'Cost difference, right-hand side and optimization gap have the distance unit.',
        ['KL relative to the product marginals is mutual information; any coupling has mutual information at most the smaller marginal entropy.'],
        ['workstation_entropic_transport.py:certify'],[OT,CUTURI]),
    formula('transport_debiased',r'S_\epsilon(a,b)=T_\epsilon(a,b)-\tfrac12 T_\epsilon(a,a)-\tfrac12 T_\epsilon(b,b)',
        'Subtract self-costs at the same epsilon. Propagate the three numerical objective intervals with their subtraction signs.',
        {'T_epsilon':'KL-regularized optimal value on the full common metric','a,b':'Two empirical measures','S_epsilon':'Debiased objective contrast'},
        'Distance unit.',['All three solves converge under identical geometry and regularization. Metric properties require additional kernel assumptions.'],
        ['workstation_entropic_transport.py:evaluate'],[FEYDY])]

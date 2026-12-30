import json
from pathlib import Path
from ctypes import c_float


def score(bundle, row):
    data = dict(row)
    if data['TotalCharges'] is None:
        data['TotalCharges'] = bundle['median']
    for col, options in bundle['categories'].items():
        if col != 'SeniorCitizen':
            for option in options:
                data[col + '_' + option] = int(row[col] == option)
    values = [c_float(data[name]).value for name in bundle['columns']]
    total = 0
    for tree in bundle['trees']:
        node = 0
        while len(tree[node]) == 4:
            feature, threshold, left, right = tree[node]
            node = left if values[feature] <= threshold else right
        total += tree[node][0]
    return total / len(bundle['trees'])


def export(model, raw, columns, median, cutoff, validation, test, probabilities):
    trees = []
    for estimator in model.estimators_:
        t = estimator.tree_
        nodes = []
        for i in range(t.node_count):
            if t.children_left[i] == -1:
                counts = t.value[i, 0]
                nodes.append([float(counts[1] / counts.sum())])
            else:
                nodes.append([int(t.feature[i]), float(t.threshold[i]),
                              int(t.children_left[i]), int(t.children_right[i])])
        trees.append(nodes)
    cats = {k: sorted(raw[k].dropna().unique().tolist()) for k in raw
            if k not in ['tenure', 'MonthlyCharges', 'TotalCharges']}
    bundle = dict(trees=trees, categories=cats, columns=list(columns), median=float(median),
                  cutoff=float(cutoff), validation=validation, test=test)
    content = json.dumps(bundle, allow_nan=False, separators=(',', ':'))
    saved = json.loads(content)
    errors = [abs(score(saved, row) - p) for row, p in zip(
        raw.loc[probabilities.index].fillna({'TotalCharges':median}).to_dict('records'),
        probabilities, strict=True)]
    assert max(errors) < 1e-10
    print('Verified', len(errors), 'predictions. Maximum difference', max(errors))
    Path('model.json').write_text(content)

const {
  useEffect,
  useState
} = React;
const addons = ['OnlineSecurity', 'OnlineBackup', 'TechSupport', 'DeviceProtection', 'StreamingTV', 'StreamingMovies'];
const sample = {
  reference: 'DEMO-104',
  tenure: 6,
  MonthlyCharges: 85,
  TotalCharges: 510,
  gender: 'Female',
  SeniorCitizen: 0,
  Partner: 'No',
  Dependents: 'No',
  Contract: 'Month-to-month',
  PaymentMethod: 'Electronic check',
  PaperlessBilling: 'Yes',
  InternetService: 'Fiber optic',
  PhoneService: 'Yes',
  MultipleLines: 'No',
  ...Object.fromEntries(addons.map(k => [k, 'No']))
};
const groups = [['Account', ['reference', 'Contract', 'tenure', 'MonthlyCharges', 'TotalCharges', 'PaymentMethod', 'PaperlessBilling']], ['Services', ['InternetService', 'PhoneService', 'MultipleLines', ...addons]], ['Household', ['gender', 'SeniorCitizen', 'Partner', 'Dependents']]];
const names = {
  reference: 'Account alias',
  tenure: 'Tenure (months)',
  MonthlyCharges: 'Monthly bill ($)',
  TotalCharges: 'Total billed ($)',
  gender: 'Gender',
  SeniorCitizen: 'Senior citizen'
};
const max = {
  tenure: 72,
  MonthlyCharges: 200,
  TotalCharges: 15000
};
const pct = n => (n * 100).toFixed(1) + '%';
async function api(path, data) {
  const r = await fetch('/api/' + path, data ? {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  } : {});
  const j = await r.json();
  if (!r.ok) throw Error(typeof j.detail === 'string' ? j.detail : 'Check the account fields and try again.');
  return j;
}
function App() {
  const [m, setM] = useState(),
    [rows, setRows] = useState([]),
    [page, go] = useState('Score account'),
    [x, setX] = useState(sample);
  const [result, setResult] = useState(),
    [error, warn] = useState(''),
    [busy, setBusy] = useState(false),
    [query, search] = useState('');
  useEffect(() => {
    Promise.all([api('model'), api('predictions')]).then(([a, b]) => {
      setM(a);
      setRows(b);
    }).catch(e => warn(e.message));
  }, []);
  if (!m) return /*#__PURE__*/React.createElement("main", null, error || 'Loading model…');
  function edit(k, v) {
    const next = {
      ...x,
      [k]: v
    };
    if (k === 'InternetService') for (const f of addons) next[f] = v === 'No' ? 'No internet service' : x[f] === 'Yes' ? 'Yes' : 'No';
    if (k === 'PhoneService') next.MultipleLines = v === 'No' ? 'No phone service' : 'No';
    setX(next);
    setResult(null);
    warn('');
  }
  function field(k) {
    const opts = m.categories[k],
      off = String(x[k]).startsWith('No ');
    return /*#__PURE__*/React.createElement("label", {
      key: k
    }, names[k] || k.replace(/([a-z])([A-Z])/g, '$1 $2'), opts ? /*#__PURE__*/React.createElement("select", {
      disabled: off,
      value: x[k],
      onChange: e => edit(k, k === 'SeniorCitizen' ? +e.target.value : e.target.value)
    }, opts.filter(o => off ? o === x[k] : !String(o).startsWith('No ')).map(o => /*#__PURE__*/React.createElement("option", {
      value: o,
      key: o
    }, k === 'SeniorCitizen' ? o ? 'Yes' : 'No' : o))) : k === 'reference' ? /*#__PURE__*/React.createElement("input", {
      required: true,
      pattern: "[A-Za-z0-9_\\-]{1,28}",
      title: "Use up to 28 letters, digits, underscores or hyphens",
      value: x[k],
      onChange: e => edit(k, e.target.value)
    }) : /*#__PURE__*/React.createElement("input", {
      type: "number",
      min: "0",
      max: max[k],
      step: k === 'tenure' ? 1 : .01,
      required: true,
      value: x[k],
      onChange: e => edit(k, e.target.value === '' ? '' : +e.target.value)
    }));
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    warn('');
    try {
      const r = await api('predictions', x);
      setResult(r);
      window.scrollTo(0, 0);
      setRows(await api('predictions'));
    } catch (err) {
      warn(err.message);
    } finally {
      setBusy(false);
    }
  }
  const t = m.test;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("header", null, /*#__PURE__*/React.createElement("nav", null, /*#__PURE__*/React.createElement("strong", null, /*#__PURE__*/React.createElement("i", null, "R"), " RetainIQ"), ['Score account', 'History', 'Model report'].map(p => /*#__PURE__*/React.createElement("button", {
    key: p,
    className: page === p ? 'active' : '',
    onClick: () => go(p)
  }, p)))), /*#__PURE__*/React.createElement("main", null, /*#__PURE__*/React.createElement("small", null, "TELECOM / RETENTION"), /*#__PURE__*/React.createElement("h1", null, {
    'Score account': 'Customer review',
    History: 'Scoring history',
    'Model report': 'Model performance'
  }[page]), error && /*#__PURE__*/React.createElement("p", {
    role: "alert"
  }, error), page === 'Score account' && /*#__PURE__*/React.createElement("div", {
    className: "layout"
  }, /*#__PURE__*/React.createElement("form", {
    onSubmit: submit
  }, /*#__PURE__*/React.createElement("fieldset", {
    disabled: busy
  }, groups.map(([name, keys], i) => /*#__PURE__*/React.createElement("section", {
    key: name
  }, /*#__PURE__*/React.createElement("h2", null, /*#__PURE__*/React.createElement("em", null, "0", i + 1), name), /*#__PURE__*/React.createElement("div", {
    className: "fields"
  }, keys.map(field))))), /*#__PURE__*/React.createElement("button", {
    className: "primary",
    disabled: busy
  }, busy ? 'Saving…' : 'Score & save account →'), /*#__PURE__*/React.createElement("button", {
    disabled: busy,
    onClick: () => {
      setX(sample);
      setResult(null);
      warn('');
    },
    type: "button"
  }, "Reset example")), /*#__PURE__*/React.createElement("aside", {
    "aria-live": "polite"
  }, /*#__PURE__*/React.createElement("article", null, /*#__PURE__*/React.createElement("small", null, "CHURN SCORE"), /*#__PURE__*/React.createElement("div", {
    className: "big"
  }, result ? pct(result.score) : '—'), /*#__PURE__*/React.createElement("div", {
    className: "track"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: pct(result?.score || 0)
    }
  }), /*#__PURE__*/React.createElement("b", {
    style: {
      left: pct(m.cutoff)
    }
  })), /*#__PURE__*/React.createElement("p", null, "Review cutoff \xB7 ", pct(m.cutoff)), /*#__PURE__*/React.createElement("h2", null, result ? result.score >= m.cutoff ? 'Prioritize for review' : 'Below cutoff' : 'Ready to score'), result ? /*#__PURE__*/React.createElement("p", null, "Saved ", result.reference, " in History.") : /*#__PURE__*/React.createElement("p", null, "Edit the example, then score the account to save a snapshot.")), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("h2", null, "About this score"), /*#__PURE__*/React.createElement("p", null, m.name, " \xB7 IBM Telco"), /*#__PURE__*/React.createElement("p", null, "Scores estimate historical churn risk. They cannot tell you whether an offer will prevent cancellation."), /*#__PURE__*/React.createElement("p", null, "Use sample aliases only. Inputs are stored locally in SQLite.")))), page === 'History' && /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("h2", null, "Latest 100 predictions"), /*#__PURE__*/React.createElement("input", {
    "aria-label": "Filter history",
    placeholder: "Find an alias",
    value: query,
    onChange: e => search(e.target.value)
  }), /*#__PURE__*/React.createElement("div", {
    className: "scroll"
  }, /*#__PURE__*/React.createElement("table", null, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, ['Alias', 'Saved (UTC)', 'Score', 'Decision', 'Scenario'].map(k => /*#__PURE__*/React.createElement("th", {
    key: k
  }, k)))), /*#__PURE__*/React.createElement("tbody", null, rows.filter(r => r.reference.toLowerCase().includes(query.toLowerCase())).map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.id
  }, /*#__PURE__*/React.createElement("td", null, r.reference), /*#__PURE__*/React.createElement("td", null, r.created), /*#__PURE__*/React.createElement("td", null, pct(r.score)), /*#__PURE__*/React.createElement("td", null, r.score >= r.cutoff ? 'Review' : 'Below cutoff'), /*#__PURE__*/React.createElement("td", null, /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      setX({
        ...r.inputs,
        reference: r.reference
      });
      setResult(null);
      go('Score account');
    }
  }, "Load \u2197"))))))), !rows.length && /*#__PURE__*/React.createElement("p", null, "Score an account to start your history.")), page === 'Model report' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("article", null, /*#__PURE__*/React.createElement("small", null, "HELD-OUT TEST \xB7 ", m.name.toUpperCase()), /*#__PURE__*/React.createElement("div", {
    className: "stats"
  }, ['ROC_AUC', 'precision', 'recall', 'F1'].map(k => /*#__PURE__*/React.createElement("div", {
    key: k
  }, /*#__PURE__*/React.createElement("h2", null, t[k].toFixed(3)), k.replace('_', ' ')))), /*#__PURE__*/React.createElement("p", null, "At ", pct(m.cutoff), ", ", t.flagged, " accounts were flagged. The model caught ", t.caught, " churners, missed ", t.missed, " and generated ", t.false_alerts, " false alerts.")), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("h2", null, "Validation average precision"), Object.entries(m.validation).map(([k, v]) => /*#__PURE__*/React.createElement("div", {
    key: k
  }, /*#__PURE__*/React.createElement("p", null, k, " \xB7 ", v.AP.toFixed(3)), /*#__PURE__*/React.createElement("div", {
    className: "track"
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: pct(v.AP)
    }
  })))), /*#__PURE__*/React.createElement("p", null, "Random Forest is the deployed model. The cutoff maximizes validation F1 on a grid from 5% to 95%. Model ", m.version, ".")))));
}
ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(App, null));

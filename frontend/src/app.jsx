const { useEffect, useState } = React;

const ADDONS = [
  'OnlineSecurity',
  'OnlineBackup',
  'TechSupport',
  'DeviceProtection',
  'StreamingTV',
  'StreamingMovies',
];

const SAMPLE_ACCOUNT = {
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
  ...Object.fromEntries(ADDONS.map((key) => [key, 'No'])),
};

const FIELD_GROUPS = [
  [
    'Account',
    [
      'reference',
      'Contract',
      'tenure',
      'MonthlyCharges',
      'TotalCharges',
      'PaymentMethod',
      'PaperlessBilling',
    ],
  ],
  ['Services', ['InternetService', 'PhoneService', 'MultipleLines', ...ADDONS]],
  ['Household', ['gender', 'SeniorCitizen', 'Partner', 'Dependents']],
];

const FIELD_LABELS = {
  reference: 'Account alias',
  tenure: 'Tenure (months)',
  MonthlyCharges: 'Monthly bill ($)',
  TotalCharges: 'Total billed ($)',
  gender: 'Gender',
  SeniorCitizen: 'Senior citizen',
};

const FIELD_MAX = {
  tenure: 72,
  MonthlyCharges: 200,
  TotalCharges: 15000,
};

const NAV_PAGES = ['Score account', 'History', 'Model report'];

const PAGE_TITLES = {
  'Score account': 'Customer review',
  History: 'Scoring history',
  'Model report': 'Model performance',
};

const formatPercent = (value) => (value * 100).toFixed(1) + '%';

async function api(path, data) {
  const response = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {}
  );
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      typeof payload.detail === 'string'
        ? payload.detail
        : 'Check the account fields and try again.'
    );
  }

  return payload;
}

function App() {
  const [model, setModel] = useState();
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState('Score account');
  const [formData, setFormData] = useState(SAMPLE_ACCOUNT);
  const [result, setResult] = useState();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    Promise.all([api('model'), api('predictions')])
      .then(([modelData, predictionRows]) => {
        setModel(modelData);
        setRows(predictionRows);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (!model) {
    return <main>{error || 'Loading model…'}</main>;
  }

  function handleFieldChange(key, value) {
    const next = { ...formData, [key]: value };

    if (key === 'InternetService') {
      for (const addon of ADDONS) {
        next[addon] =
          value === 'No'
            ? 'No internet service'
            : formData[addon] === 'Yes'
              ? 'Yes'
              : 'No';
      }
    }

    if (key === 'PhoneService') {
      next.MultipleLines = value === 'No' ? 'No phone service' : 'No';
    }

    setFormData(next);
    setResult(null);
    setError('');
  }

  function renderField(key) {
    const options = model.categories[key];
    const isDisabled = String(formData[key]).startsWith('No ');
    const label =
      FIELD_LABELS[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2');

    return (
      <label key={key}>
        {label}
        {options ? (
          <select
            disabled={isDisabled}
            value={formData[key]}
            onChange={(e) =>
              handleFieldChange(
                key,
                key === 'SeniorCitizen' ? +e.target.value : e.target.value
              )
            }
          >
            {options
              .filter((option) =>
                isDisabled
                  ? option === formData[key]
                  : !String(option).startsWith('No ')
              )
              .map((option) => (
                <option value={option} key={option}>
                  {key === 'SeniorCitizen' ? (option ? 'Yes' : 'No') : option}
                </option>
              ))}
          </select>
        ) : key === 'reference' ? (
          <input
            required
            pattern="[A-Za-z0-9_\-]{1,28}"
            title="Use up to 28 letters, digits, underscores or hyphens"
            value={formData[key]}
            onChange={(e) => handleFieldChange(key, e.target.value)}
          />
        ) : (
          <input
            type="number"
            min="0"
            max={FIELD_MAX[key]}
            step={key === 'tenure' ? 1 : 0.01}
            required
            value={formData[key]}
            onChange={(e) =>
              handleFieldChange(
                key,
                e.target.value === '' ? '' : +e.target.value
              )
            }
          />
        )}
      </label>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');

    try {
      const prediction = await api('predictions', formData);
      setResult(prediction);
      window.scrollTo(0, 0);
      setRows(await api('predictions'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const testMetrics = model.test;
  const filteredRows = rows.filter((row) =>
    row.reference.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <header>
        <nav>
          <strong>
            <i>R</i> RetainIQ
          </strong>
          {NAV_PAGES.map((navPage) => (
            <button
              key={navPage}
              className={page === navPage ? 'active' : ''}
              onClick={() => setPage(navPage)}
            >
              {navPage}
            </button>
          ))}
        </nav>
      </header>

      <main>
        <small>TELECOM / RETENTION</small>
        <h1>{PAGE_TITLES[page]}</h1>
        {error && <p role="alert">{error}</p>}

        {page === 'Score account' && (
          <div className="layout">
            <form onSubmit={handleSubmit}>
              <fieldset disabled={busy}>
                {FIELD_GROUPS.map(([groupName, keys], index) => (
                  <section key={groupName}>
                    <h2>
                      <em>0{index + 1}</em>
                      {groupName}
                    </h2>
                    <div className="fields">{keys.map(renderField)}</div>
                  </section>
                ))}
              </fieldset>

              <button className="primary" disabled={busy}>
                {busy ? 'Saving…' : 'Score & save account →'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setFormData(SAMPLE_ACCOUNT);
                  setResult(null);
                  setError('');
                }}
              >
                Reset example
              </button>
            </form>

            <aside aria-live="polite">
              <article>
                <small>CHURN SCORE</small>
                <div className="big">
                  {result ? formatPercent(result.score) : '—'}
                </div>
                <div className="track">
                  <div style={{ width: formatPercent(result?.score || 0) }} />
                  <b style={{ left: formatPercent(model.cutoff) }} />
                </div>
                <p>Review cutoff · {formatPercent(model.cutoff)}</p>
                <h2>
                  {result
                    ? result.score >= model.cutoff
                      ? 'Prioritize for review'
                      : 'Below cutoff'
                    : 'Ready to score'}
                </h2>
                {result ? (
                  <p>Saved {result.reference} in History.</p>
                ) : (
                  <p>
                    Edit the example, then score the account to save a snapshot.
                  </p>
                )}
              </article>

              <section>
                <h2>About this score</h2>
                <p>{model.name} · IBM Telco</p>
                <p>
                  Scores estimate historical churn risk. They cannot tell you
                  whether an offer will prevent cancellation.
                </p>
                <p>Use sample aliases only. Inputs are stored locally in SQLite.</p>
              </section>
            </aside>
          </div>
        )}

        {page === 'History' && (
          <section>
            <h2>Latest 100 predictions</h2>
            <input
              aria-label="Filter history"
              placeholder="Find an alias"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {['Alias', 'Saved (UTC)', 'Score', 'Decision', 'Scenario'].map(
                      (heading) => (
                        <th key={heading}>{heading}</th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.reference}</td>
                      <td>{row.created}</td>
                      <td>{formatPercent(row.score)}</td>
                      <td>
                        {row.score >= row.cutoff ? 'Review' : 'Below cutoff'}
                      </td>
                      <td>
                        <button
                          onClick={() => {
                            setFormData({
                              ...row.inputs,
                              reference: row.reference,
                            });
                            setResult(null);
                            setPage('Score account');
                          }}
                        >
                          Load ↗
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!rows.length && <p>Score an account to start your history.</p>}
          </section>
        )}

        {page === 'Model report' && (
          <>
            <article>
              <small>HELD-OUT TEST · {model.name.toUpperCase()}</small>
              <div className="stats">
                {['ROC_AUC', 'precision', 'recall', 'F1'].map((metricKey) => (
                  <div key={metricKey}>
                    <h2>{testMetrics[metricKey].toFixed(3)}</h2>
                    {metricKey.replace('_', ' ')}
                  </div>
                ))}
              </div>
              <p>
                At {formatPercent(model.cutoff)}, {testMetrics.flagged} accounts
                were flagged. The model caught {testMetrics.caught} churners,
                missed {testMetrics.missed} and generated{' '}
                {testMetrics.false_alerts} false alerts.
              </p>
            </article>

            <section>
              <h2>Validation average precision</h2>
              {Object.entries(model.validation).map(([name, metrics]) => (
                <div key={name}>
                  <p>
                    {name} · {metrics.AP.toFixed(3)}
                  </p>
                  <div className="track">
                    <div style={{ width: formatPercent(metrics.AP) }} />
                  </div>
                </div>
              ))}
              <p>
                Random Forest is the deployed model. The cutoff maximizes
                validation F1 on a grid from 5% to 95%. Model {model.version}.
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

const {useEffect,useState}=React
const addons=['OnlineSecurity','OnlineBackup','TechSupport','DeviceProtection','StreamingTV','StreamingMovies']
const sample={reference:'DEMO-104',tenure:6,MonthlyCharges:85,TotalCharges:510,gender:'Female',SeniorCitizen:0,Partner:'No',Dependents:'No',Contract:'Month-to-month',PaymentMethod:'Electronic check',PaperlessBilling:'Yes',InternetService:'Fiber optic',PhoneService:'Yes',MultipleLines:'No',...Object.fromEntries(addons.map(k=>[k,'No']))}
const groups=[
 ['Account',['reference','Contract','tenure','MonthlyCharges','TotalCharges','PaymentMethod','PaperlessBilling']],
 ['Services',['InternetService','PhoneService','MultipleLines',...addons]],
 ['Household',['gender','SeniorCitizen','Partner','Dependents']]]
const names={reference:'Account alias',tenure:'Tenure (months)',MonthlyCharges:'Monthly bill ($)',TotalCharges:'Total billed ($)',gender:'Gender',SeniorCitizen:'Senior citizen'}
const max={tenure:72,MonthlyCharges:200,TotalCharges:15000}
const pct=n=>(n*100).toFixed(1)+'%'
async function api(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const j=await r.json()
 if(!r.ok)throw Error(typeof j.detail==='string'?j.detail:'Check the account fields and try again.')
 return j
}
function App(){
 const [m,setM]=useState(),[rows,setRows]=useState([]),[page,go]=useState('Score account'),[x,setX]=useState(sample)
 const [result,setResult]=useState(),[error,warn]=useState(''),[busy,setBusy]=useState(false),[query,search]=useState('')
 useEffect(()=>{Promise.all([api('model'),api('predictions')]).then(([a,b])=>{setM(a);setRows(b)}).catch(e=>warn(e.message))},[])
 if(!m)return <main>{error||'Loading model…'}</main>
 function edit(k,v){
  const next={...x,[k]:v}
  if(k==='InternetService')for(const f of addons)next[f]=v==='No'?'No internet service':x[f]==='Yes'?'Yes':'No'
  if(k==='PhoneService')next.MultipleLines=v==='No'?'No phone service':'No'
  setX(next);setResult(null);warn('')
 }
 function field(k){
  const opts=m.categories[k], off=String(x[k]).startsWith('No ')
  return <label key={k}>{names[k]||k.replace(/([a-z])([A-Z])/g,'$1 $2')}
   {opts?<select disabled={off} value={x[k]} onChange={e=>edit(k,k==='SeniorCitizen'?+e.target.value:e.target.value)}>
    {opts.filter(o=>off?o===x[k]:!String(o).startsWith('No ')).map(o=><option value={o} key={o}>{k==='SeniorCitizen'?(o?'Yes':'No'):o}</option>)}
   </select>:k==='reference'?<input required pattern="[A-Za-z0-9_\-]{1,28}" title="Use up to 28 letters, digits, underscores or hyphens" value={x[k]} onChange={e=>edit(k,e.target.value)}/>:
   <input type="number" min="0" max={max[k]} step={k==='tenure'?1:.01} required value={x[k]} onChange={e=>edit(k,e.target.value===''?'':+e.target.value)}/>}</label>
 }
 async function submit(e){
  e.preventDefault(); setBusy(true); warn('')
  try{const r=await api('predictions',x);setResult(r);window.scrollTo(0,0);setRows(await api('predictions'))}
  catch(err){warn(err.message)}finally{setBusy(false)}
 }
 const t=m.test
 return <><header><nav><strong><i>R</i> RetainIQ</strong>{['Score account','History','Model report'].map(p=><button key={p} className={page===p?'active':''} onClick={()=>go(p)}>{p}</button>)}</nav></header>
 <main><small>TELECOM / RETENTION</small><h1>{{'Score account':'Customer review',History:'Scoring history','Model report':'Model performance'}[page]}</h1>
 {error&&<p role="alert">{error}</p>}
 {page==='Score account'&&<div className="layout"><form onSubmit={submit}><fieldset disabled={busy}>
 {groups.map(([name,keys],i)=><section key={name}><h2><em>0{i+1}</em>{name}</h2><div className="fields">{keys.map(field)}</div></section>)}
 </fieldset><button className="primary" disabled={busy}>{busy?'Saving…':'Score & save account →'}</button>
 <button disabled={busy} onClick={()=>{setX(sample);setResult(null);warn('')}} type="button">Reset example</button></form>
 <aside aria-live="polite"><article><small>CHURN SCORE</small><div className="big">{result?pct(result.score):'—'}</div>
 <div className="track"><div style={{width:pct(result?.score||0)}}/><b style={{left:pct(m.cutoff)}}/></div>
 <p>Review cutoff · {pct(m.cutoff)}</p><h2>{result?(result.score>=m.cutoff?'Prioritize for review':'Below cutoff'):'Ready to score'}</h2>
 {result?<p>Saved {result.reference} in History.</p>:<p>Edit the example, then score the account to save a snapshot.</p>}</article>
 <section><h2>About this score</h2><p>{m.name} · IBM Telco</p><p>Scores estimate historical churn risk. They cannot tell you whether an offer will prevent cancellation.</p><p>Use sample aliases only. Inputs are stored locally in SQLite.</p></section></aside></div>}
 {page==='History'&&<section><h2>Latest 100 predictions</h2><input aria-label="Filter history" placeholder="Find an alias" value={query} onChange={e=>search(e.target.value)}/>
 <div className="scroll"><table><thead><tr>{['Alias','Saved (UTC)','Score','Decision','Scenario'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>
 {rows.filter(r=>r.reference.toLowerCase().includes(query.toLowerCase())).map(r=><tr key={r.id}><td>{r.reference}</td><td>{r.created}</td><td>{pct(r.score)}</td><td>{r.score>=r.cutoff?'Review':'Below cutoff'}</td><td><button onClick={()=>{setX({...r.inputs,reference:r.reference});setResult(null);go('Score account')}}>Load ↗</button></td></tr>)}</tbody></table></div>
 {!rows.length&&<p>Score an account to start your history.</p>}</section>}
 {page==='Model report'&&<><article><small>HELD-OUT TEST · {m.name.toUpperCase()}</small><div className="stats">{['ROC_AUC','precision','recall','F1'].map(k=><div key={k}><h2>{t[k].toFixed(3)}</h2>{k.replace('_',' ')}</div>)}</div>
 <p>At {pct(m.cutoff)}, {t.flagged} accounts were flagged. The model caught {t.caught} churners, missed {t.missed} and generated {t.false_alerts} false alerts.</p></article>
 <section><h2>Validation average precision</h2>{Object.entries(m.validation).map(([k,v])=><div key={k}><p>{k} · {v.AP.toFixed(3)}</p><div className="track"><div style={{width:pct(v.AP)}}/></div></div>)}<p>Random Forest is the deployed model. The cutoff maximizes validation F1 on a grid from 5% to 95%. Model {m.version}.</p></section></>}
 </main></>
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>)



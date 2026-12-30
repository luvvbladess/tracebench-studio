import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { parseReport, filterCases, totals, budgetFailure, failureGroup, type Filter, type CaseResult } from './report';
import demo from './demo.json';
import './style.css';

const demoReport = parseReport(demo);

function CaseRow({ result }: { result: CaseResult }) {
  const [open, setOpen] = useState(!result.passed);
  return <article className={`case ${result.passed ? 'healthy' : 'broken'}`}>
    <button className="case-head" onClick={() => setOpen(v => !v)} aria-expanded={open}>
      <span className="chevron">{open ? '−' : '+'}</span>
      <span className="case-name">{result.id}</span>
      <span className="case-count">{result.failures.length} {result.failures.length === 1 ? 'issue' : 'issues'}</span>
      <span className={`status ${result.passed ? 'pass' : 'fail'}`}>{result.passed ? 'PASS' : 'FAIL'}</span>
    </button>
    {open && <div className="case-body">{result.passed ? <p className="muted">All configured checks passed.</p> :
      result.failures.map((failure, i) => {
        const budget = budgetFailure(failure);
        return <div className="finding" key={i}><span className="tag">{failureGroup(failure)}</span><div className="detail"><code>{failure}</code>
          {budget && <div className="budget"><div className="meter" aria-label={`Actual ${budget.actual}, limit ${budget.limit} ${budget.unit}`}><i style={{width: `${100 * budget.limit / budget.actual}%`}}/></div><span>Limit {budget.limit} {budget.unit} <b>·</b> Actual {budget.actual} {budget.unit}</span></div>}
        </div></div>;
      })}
    </div>}
  </article>;
}

export function App() {
  const [report, setReport] = useState(demoReport);
  const [source, setSource] = useState('regressed.json');
  const [sample, setSample] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const filtered = filterCases(report, filter, query);
  const total = report.results.length;
  const checks = totals(report);
  const ratio = total ? Math.round(report.passed / total * 100) : 0;

  async function loadFile(file?: File) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose a report smaller than 5 MB.');
      setReport(parseReport(JSON.parse(await file.text())));
      setSource(file.name); setSample(false); setQuery(''); setFilter('all'); setRevision(v => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the report.');
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  }
  function loadDemo() {
    setReport(demoReport); setSource('regressed.json'); setSample(true);
    setFilter('all'); setQuery(''); setError(''); setRevision(v => v + 1);
  }
  return <div className="shell">
    <aside><div className="brand"><span className="mark">▥</span><strong>tracebench<span> / studio</span></strong></div><p className="aside-label">WORKSPACE</p><nav><a href="#overview" className="nav-active">◉ &nbsp; Run overview</a><a href="#cases">☷ &nbsp; Case reports</a></nav><div className="aside-foot"><span className="online"/>Local workspace<p>No data leaves this browser.</p><a href="https://github.com/luvvbladess/tracebench" target="_blank" rel="noreferrer">Tracebench CLI ↗</a></div></aside>
    <main>
      <header><span className="crumb">Workspace <b>/</b> Reports</span><span className="local">OFFLINE VIEWER</span></header>
      <section id="overview" className="intro"><div><p className="eyebrow">RUN ANALYSIS</p><h1>Agent regression report</h1><p className="muted">Inspect recorded evaluations without calling a model.</p></div><div className="actions"><button className="secondary" onClick={loadDemo} disabled={busy}>Load sample</button><button className="primary" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? 'Reading…' : 'Import report ↗'}</button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => void loadFile(e.target.files?.[0])}/></div></section>
      {error && <div className="error" role="alert"><strong>Could not import report.</strong> {error} Previous report retained.<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
      <div className="source"><span className="file-icon">▤</span><div><strong>{source}</strong><span>{sample ? 'Synthetic CLI sample · includes deliberate regressions' : 'Imported from your device'}</span></div><span className="source-badge">{sample ? 'SAMPLE' : 'LOCAL FILE'}</span></div>
      <section className="metrics" aria-label="Run summary">
        <div className="metric"><label>Pass rate</label><strong>{total ? ratio + '%' : 'n/a'}</strong><div className="passbar"><i style={{width:`${ratio}%`}}/></div></div>
        <div className="metric"><label>Total cases</label><strong>{total}</strong><small>{report.passed} passed · {report.failed} failed</small></div>
        <div className="metric"><label>Failed checks</label><strong className={checks.failures ? 'warn' : ''}>{checks.failures}</strong><small>Across {report.failed} failed cases</small></div>
        <div className="metric"><label>Budget breaches</label><strong>{checks.budgets}</strong><small>Latency and cost limits</small></div>
      </section>
      <section id="cases"><div className="section-title"><h2>Case reports <span>{total}</span></h2><span className="muted">{filtered.length} shown</span></div><div className="toolbar"><div className="tabs" aria-label="Filter by status">{(['all','failed','passed'] as Filter[]).map(f => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={filter === f ? 'active' : ''}>{f[0].toUpperCase()+f.slice(1)} <span>{f === 'all' ? total : report[f]}</span></button>)}</div><input className="search" type="search" placeholder="Search cases or issues" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search cases or issues"/></div>
      <div className="case-list">{filtered.length ? filtered.map((result,index) => <CaseRow key={revision+':'+result.id+':'+index} result={result}/>) : <div className="empty"><h3>No matching cases</h3><p>Clear the search or choose a different status.</p><button className="secondary" onClick={() => {setQuery('');setFilter('all');}}>Reset filters</button></div>}</div></section>
      <footer>Tracebench Studio · JSON report viewer <span>Counts reflect the supplied CLI report.</span></footer>
    </main>
  </div>;
}
const root = document.getElementById('root');
if (root) createRoot(root).render(<App/>);

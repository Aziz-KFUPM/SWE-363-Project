import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { api, fieldErrors } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Field from "../../components/Field";

// Today as YYYY-MM-DD in the company time zone
const todayIn = (timeZone) => new Date().toLocaleDateString("en-CA", { timeZone });

// Line chart drawn with plain SVG
function LineChart({ points }) {
  const max = Math.max(...points.map((p) => p.count), 1);
  const x = (i) => 30 + (i * 240) / Math.max(points.length - 1, 1);
  const y = (c) => 110 - (c / max) * 80;
  return (
    <svg viewBox="0 0 300 140" className="line-chart" role="img" aria-label="Incidents per week">
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={points.map((p, i) => `${x(i)},${y(p.count)}`).join(" ")} />
      {points.map((p, i) => (
        <g key={`${p.year}-${p.week}`}>
          <circle cx={x(i)} cy={y(p.count)} r="4" fill="currentColor" />
          <text x={x(i)} y={y(p.count) - 10} textAnchor="middle">{p.count}</text>
          <text x={x(i)} y="134" textAnchor="middle">{p.week}</text>
        </g>
      ))}
    </svg>
  );
}

// FR-SV7 compliance reports with summary cards and two charts
export default function Reports() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayIn(user.company?.timezone || "Asia/Riyadh");
  const initial = { from: `${today.slice(0, 8)}01`, to: today, site: "" };

  const [sites, setSites] = useState([]);
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [report, setReport] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api("/worksites").then(setSites).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ from: filters.from, to: filters.to, ...(filters.site && { site: filters.site }) });
    api(`/reports?${params}`)
      .then((data) => { setReport(data); setErrors({}); })
      .catch((err) => setErrors({ form: err.message, ...fieldErrors(err) }));
  }, [filters]);

  const setD = (e) => setDraft({ ...draft, [e.target.name]: e.target.value });

  const apply = () => {
    if (!draft.from || !draft.to || draft.to < draft.from) return setErrors({ from: "Start date must be on or before end date." });
    setFilters(draft);
  };

  const t = report?.tasks;
  const inc = report?.incidents;
  const empty = report?.empty;
  const maxType = Math.max(...(inc?.byType.map((x) => x.count) || []), 1);
  const siteLabel = report?.site ? report.site.name : "All authorized sites";

  return (
    <div>
      <PageTitle title="Reports and summaries" />
      {errors.form && !errors.from && !errors.to && <Banner type="danger">{errors.form}</Banner>}
      <div className="row no-print" style={{ alignItems: "flex-end" }}>
        <Field label="Start date" error={errors.from}>
          <input type="date" name="from" value={draft.from} onChange={setD} />
        </Field>
        <Field label="End date" error={errors.to}>
          <input type="date" name="to" value={draft.to} onChange={setD} />
        </Field>
        <Field label="Site">
          <select name="site" value={draft.site} onChange={setD}>
            <option value="">All authorized</option>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="actions no-print" style={{ marginTop: 0 }}>
        <button className="btn btn-primary" onClick={apply}>Apply Filters</button>
      </div>

      {report && <p className="hint">Report for {siteLabel} / {report.from} to {report.to}</p>}

      {report && empty && (
        <div className="card muted">
          <h2>No records match these filters</h2>
          <p>Try a wider date range or another site.</p>
        </div>
      )}
      {report && !empty && (
        <>
          <div className="card-grid stat-grid">
            <div className="card"><h3>Assignments / completed</h3><p className="stat">{t.scheduled} / {t.completed}</p></div>
            <div className="card"><h3>High authorizations</h3><p className="stat">{t.highAuthorizations}</p></div>
            <div className="card">
              <h3>Checklist rate</h3>
              <p className="stat">{t.checklistTotal ? `${Math.round((t.checklistDone / t.checklistTotal) * 100)}% (${t.checklistDone}/${t.checklistTotal})` : "No site-days yet"}</p>
            </div>
            <div className="card"><h3>Missed assignments</h3><p className="stat">{t.missed}</p></div>
          </div>

          <div className="card-grid">
            <div className="card">
              <h2>Incidents per week / {inc.total} total</h2>
              {inc.perWeek.length ? <LineChart points={inc.perWeek} /> : <p className="hint">No incidents in this period.</p>}
            </div>
            <div className="card">
              <h2>Incidents by type</h2>
              {inc.byType.map((x) => (
                <div className="hbar-row" key={x.type}>
                  <span className="hbar-label">{x.type}</span>
                  <div className="hbar" style={{ width: `${(x.count / maxType) * 60}%` }} />
                  <span>{x.count}</span>
                </div>
              ))}
              {inc.byType.length === 0 && <p className="hint">No incidents in this period.</p>}
            </div>
          </div>
        </>
      )}

      <div className="actions no-print">
        <button className="btn" onClick={() => window.print()} disabled={!report || empty}>Print / Save PDF</button>
        <button className="btn" onClick={() => navigate("/incidents")}>Source records</button>
      </div>
    </div>
  );
}

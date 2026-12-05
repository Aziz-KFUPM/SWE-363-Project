import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../AuthContext";
import { checklistItems } from "../../data/mock";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Field from "../../components/Field";

// FR-SV4 daily site checklist
export default function Checklist() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const requestedSite = params.get("site");
  const [date] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: user.company.timezone }));
  const [worksites, setWorksites] = useState([]);
  const [siteId, setSiteId] = useState("");
  const [answers, setAnswers] = useState({});
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadedSite, setLoadedSite] = useState("");

  useEffect(() => {
    api("/worksites").then((sites) => {
      setWorksites(sites);
      setSiteId(sites.find((site) => site.id === requestedSite)?.id || sites[0]?.id || "");
    }).catch((err) => setError(err.message));
  }, [requestedSite]);

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    api(`/checklists?site=${siteId}&date=${date}`).then(([latest]) => {
      if (!active || !latest) return;
      setResult(latest);
      setAnswers(Object.fromEntries(latest.items.map(({ name, answer }) => [name, answer])));
      setNote(latest.note || "");
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => { if (active) setLoadedSite(siteId); });
    return () => { active = false; };
  }, [siteId, date]);

  const site = worksites.find((s) => s.id === siteId);
  const loading = siteId !== loadedSite;
  const setAnswer = (item, value) => setAnswers({ ...answers, [item]: value });

  const submit = async (e) => {
    e.preventDefault();
    const missing = checklistItems.filter((i) => !answers[i]);
    if (missing.length) return setError(`Answer every item: ${missing.join(", ")}`);
    setError("");
    setBusy(true);
    try {
      const saved = await api("/checklists", {
        method: "POST",
        body: { worksite: siteId, items: checklistItems.map((name) => ({ name, answer: answers[name] })), note },
      });
      setResult(saved);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setAnswers(Object.fromEntries((result?.items || []).map(({ name, answer }) => [name, answer])));
    setNote(result?.note || "");
    setError("");
  };
  const failed = result?.items.filter(({ answer }) => answer === "No").map(({ name }) => name).join(", ");

  return (
    <div>
      <PageTitle title="Daily site checklist" />
      {result?.worksite === siteId && <Banner type={result.ready ? "success" : "danger"}>
        {result.ready ? "Site ready." : `Site Not ready: ${failed}.`} Checklist saved for {site.name} by {result.submittedBy?.name || "a supervisor"}.
      </Banner>}
      {error && <Banner type="warning">{error}</Banner>}

      <form className="card" onSubmit={submit} noValidate>
        <div className="row" style={{ alignItems: "flex-end" }}>
          <Field label="Worksite">
            <select value={siteId} disabled={busy} onChange={(e) => {
              setSiteId(e.target.value);
              setAnswers({});
              setNote("");
              setResult(null);
              setError("");
            }}>
              {!worksites.length && <option value="">No active worksites</option>}
              {worksites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          {site && <h2>{site.name} / Daily checklist{result && ` / Revision ${result.revision}`}</h2>}
        </div>
        <div className="check-list">
          {checklistItems.map((item) => (
            <label key={item} className="check-row">
              <span>{item} *</span>
              <select disabled={busy || loading} value={answers[item] || ""} onChange={(e) => setAnswer(item, e.target.value)}>
                <option value="">Select</option>
                <option>Yes</option>
                <option>No</option>
              </select>
            </label>
          ))}
        </div>
        <Field label="Note (optional)">
          <textarea disabled={busy || loading} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={busy || loading || !site}>Submit Checklist</button>
          <button className="btn" type="button" disabled={busy || loading} onClick={reset}>Cancel</button>
        </div>
      </form>
      <p>Any "No" marks the site Not ready on the risk dashboard. All "Yes" shows Site ready.</p>
    </div>
  );
}

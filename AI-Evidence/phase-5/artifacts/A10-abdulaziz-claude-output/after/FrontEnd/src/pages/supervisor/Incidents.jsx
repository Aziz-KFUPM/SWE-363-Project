import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { api, fieldErrors } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";
import Field from "../../components/Field";

const allFilters = { site: "", status: "", from: "", to: "" };

// Query string with only the filters that are set
const toQuery = (filters) => {
  const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
  return params.size ? `?${params}` : "";
};

// FR-SV6 follow up incidents with filters and a required action note
export default function Incidents() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sites, setSites] = useState([]);
  const [list, setList] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState(allFilters);
  const [filters, setFilters] = useState(allFilters);
  const [selectedId, setSelectedId] = useState(null);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const timeZone = user.company?.timezone || "Asia/Riyadh";
  const when = (at) => new Date(at).toLocaleString("en-GB", { timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  useEffect(() => {
    api("/worksites").then(setSites).catch(() => {});
  }, []);

  useEffect(() => {
    api(`/incidents${toQuery(filters)}`)
      .then((data) => {
        setList(data);
        setSelectedId((id) => (data.some((i) => i.id === id) ? id : data[0]?.id || null));
        setErrors({});
      })
      .catch((err) => setErrors({ filters: err.message, ...fieldErrors(err) }))
      .finally(() => setLoaded(true));
  }, [filters]);

  const inc = list.find((i) => i.id === selectedId);

  const setD = (e) => setDraft({ ...draft, [e.target.name]: e.target.value });
  const select = (id) => { setSelectedId(id); setNote(""); setErrors({}); setMessage(""); };

  const apply = () => {
    if (draft.from && draft.to && draft.to < draft.from) return setErrors({ to: "End date must be on or after the start date" });
    setFilters(draft);
  };

  // Sends one change and puts the updated incident back in the list
  const send = async (path, method, body, done) => {
    setBusy(true);
    setErrors({});
    try {
      const updated = await api(path, { method, body });
      setList(list.map((i) => (i.id === updated.id ? updated : i)));
      setNote("");
      setMessage(done);
    } catch (err) {
      setErrors({ action: err.message, ...fieldErrors(err, { text: "note" }) });
    } finally {
      setBusy(false);
    }
  };

  const startReview = () => send(`/incidents/${inc.id}/status`, "PATCH", { status: "In review" }, `${inc.ref} is now in review`);

  const addNote = () => {
    if (!note.trim()) return setErrors({ note: "Write a note first" });
    send(`/incidents/${inc.id}/notes`, "POST", { text: note.trim() }, "Note added");
  };

  // Resolving needs a 10-1000 character action note
  const resolve = () => {
    const text = note.trim();
    if (text.length < 10 || text.length > 1000) return setErrors({ note: "Enter the action taken (10-1000 characters) before resolving." });
    send(`/incidents/${inc.id}/status`, "PATCH", { status: "Resolved", note: text }, `${inc.ref} resolved`);
  };

  return (
    <div>
      <PageTitle title="Incidents and follow-up" />
      {errors.filters && !errors.to && !errors.from && <Banner type="danger">{errors.filters}</Banner>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <Field label="Site">
          <select name="site" value={draft.site} onChange={setD}>
            <option value="">All sites</option>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select name="status" value={draft.status} onChange={setD}>
            <option value="">All</option>
            {["Open", "In review", "Resolved"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="From" error={errors.from}>
          <input type="date" name="from" value={draft.from} onChange={setD} />
        </Field>
        <Field label="To" error={errors.to}>
          <input type="date" name="to" value={draft.to} onChange={setD} />
        </Field>
      </div>
      <div className="actions" style={{ marginTop: 0 }}>
        <button className="btn btn-primary" onClick={apply}>Apply Filters</button>
        <button className="btn" onClick={() => navigate("/report-incident")}>Report Incident</button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Reference</th><th>Type</th><th>Site</th><th>Reporter</th><th>Reported</th><th>Status</th></tr>
          </thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id} className={`clickable ${i.id === selectedId ? "selected" : ""}`} onClick={() => select(i.id)}>
                <td>{i.ref}</td>
                <td>{i.type}</td>
                <td>{i.worksite?.name}</td>
                <td>{i.reporter?.name}</td>
                <td>{when(i.createdAt)}</td>
                <td><Badge kind={i.status} /></td>
              </tr>
            ))}
            {loaded && list.length === 0 && <tr><td colSpan="6">No incidents match these filters.</td></tr>}
          </tbody>
        </table>
      </div>

      {inc && (
        <div className="card">
          <h2>{inc.ref} / {inc.worksite?.name} / {when(inc.createdAt)}</h2>
          {message && <Banner type="success">{message}</Banner>}
          {errors.action && !errors.note && <Banner type="danger">{errors.action}</Banner>}
          <p>{inc.description}</p>
          <p>Type: {inc.type} / Task: {inc.task ? `${inc.task.name} (${inc.task.start}-${inc.task.end})` : "None"} / Reported by {inc.reporter?.name}</p>
          <p>
            Weather snapshot: {inc.weather?.level ? <>HI {inc.weather.heatIndex} C <Badge kind={inc.weather.level} /></> : "not available"}
            {" / "}Status: <Badge kind={inc.status} />
          </p>
          {inc.photo
            ? <p><a href={inc.photo.url} target="_blank" rel="noreferrer"><img src={inc.photo.url} alt={`Photo for ${inc.ref}`} style={{ maxWidth: 240, maxHeight: 180, borderRadius: 4 }} /></a></p>
            : <p className="hint">No photo attached.</p>}

          <h3>History</h3>
          {inc.notes.length ? (
            <ul>
              {inc.notes.map((n, k) => (
                <li key={k}>{when(n.at)} / {n.by?.name || "Unknown"}: {n.text}</li>
              ))}
            </ul>
          ) : <p className="hint">No notes yet.</p>}

          {inc.status !== "Resolved" && (
            <>
              <Field label="Action taken *" error={errors.note} hint="Resolution requires a 10-1000 character action note; history is retained.">
                <textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
              </Field>
              <div className="actions">
                {inc.status === "Open" && <button className="btn" onClick={startReview} disabled={busy}>Start Review</button>}
                <button className="btn" onClick={addNote} disabled={busy}>Add Note</button>
                <button className="btn btn-primary" onClick={resolve} disabled={busy}>Resolve</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

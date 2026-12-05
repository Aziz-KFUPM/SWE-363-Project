import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Field from "../../components/Field";

const REFRESH_MS = 60 * 1000;

// FR-SV5 monitor worker check-ins for today
export default function LiveBoard() {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState("");
  const [board, setBoard] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api("/worksites")
      .then((list) => { setSites(list); setSiteId(list[0]?.id || ""); })
      .catch((err) => setError(err.message));
  }, []);

  // The server works out Late (start passed) and Missed (30 min after start) and notifies supervisors once
  useEffect(() => {
    if (!siteId) return;
    const fetchBoard = () => api(`/live-board?site=${siteId}`).then((data) => { setBoard(data); setError(""); }).catch((err) => setError(err.message));
    fetchBoard();
    const timer = setInterval(fetchBoard, REFRESH_MS);
    return () => clearInterval(timer);
  }, [siteId]);

  const refresh = async () => {
    try {
      const data = await api(`/live-board?site=${siteId}`);
      const missed = data.counts.Missed || 0;
      setBoard(data);
      setError("");
      setMessage(missed ? `${missed} assignment${missed > 1 ? "s" : ""} marked Missed (not checked in 30 min after start). Supervisors have been notified.` : "Board refreshed, no missed check-ins.");
    } catch (err) {
      setError(err.message);
    }
  };

  const rows = board?.rows || [];

  return (
    <div>
      <PageTitle title="Live Board" />
      {error && <Banner type="danger">{error}</Banner>}
      {message && <Banner type={message.includes("Missed") ? "warning" : "success"}>{message}</Banner>}

      <div className="row" style={{ alignItems: "center" }}>
        <Field label="Worksite">
          <select value={siteId} onChange={(e) => { setSiteId(e.target.value); setMessage(""); }}>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <p className="big" style={{ fontWeight: 400, fontSize: "1.2rem" }}>
          Today / Updated {board?.time || "--:--"} / {rows.length} assignments
        </p>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Worker</th><th>Task</th><th>State</th><th>Event</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="clickable" onClick={() => setSelected(r)}>
                <td>{r.worker.name}</td>
                <td>{r.task.name} ({r.task.start})</td>
                <td><Badge kind={r.state} /></td>
                <td>{r.event}{r.flags.length > 0 && <> / <strong>{r.flags.join(", ")}</strong></>}</td>
              </tr>
            ))}
            {board && rows.length === 0 && <tr><td colSpan="4">No assignments at this worksite today.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="hint">Click a worker to see check-in time, breaks and flags. The board refreshes every minute.</p>

      <div className="actions">
        <button className="btn" onClick={refresh}>Refresh</button>
        <button className="btn" onClick={() => navigate("/dashboard")}>View weather gates</button>
      </div>

      {selected && (
        <Modal title={`Worker details / ${selected.worker.name}`} onClose={() => setSelected(null)}>
          <p><strong>Task:</strong> {selected.task.name} ({selected.task.start}-{selected.task.end})</p>
          <p><strong>State:</strong> <Badge kind={selected.state} /></p>
          <p><strong>Check-in time:</strong> {selected.checkIn ? selected.checkIn.time : "Not checked in"}</p>
          <p><strong>Breaks:</strong> {selected.breaks.length ? selected.breaks.join(", ") : "None"}</p>
          <p><strong>Flags:</strong> {selected.flags.length ? selected.flags.join(", ") : "None"}</p>
          {selected.flags.includes("Outside radius") && (
            <Banner type="warning">
              Check-in location was {selected.checkIn.distance != null ? `${Math.round(selected.checkIn.distance)} m` : "not available"} from the worksite.
              Reason given: {selected.checkIn.reason || "none"}.
            </Banner>
          )}
          <div className="actions">
            <button className="btn btn-primary" onClick={() => setSelected(null)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

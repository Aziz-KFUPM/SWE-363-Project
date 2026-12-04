import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Field from "../../components/Field";
import { readinessText } from "./MyDay";

// Seconds since midnight in Riyadh, used by the break timer
const riyadhSeconds = () => {
  const [h, m, s] = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour12: false }).split(":").map(Number);
  return h * 3600 + m * 60 + s;
};
const toSeconds = (hhmm) => Number(hhmm.slice(0, 2)) * 3600 + Number(hhmm.slice(3, 5)) * 60;
const fmt = (s) => [s / 3600, (s % 3600) / 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

// Device location, or null if the browser cannot provide it (FR-W2, NFR-9: only read at check-in)
const getLocation = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 8000 }
    );
  });

// FR-W2 check in, FR-W3 breaks, FR-W4 complete or couldn't finish
export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null); // { task, weather, ready }
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modal, setModal] = useState(null); // location | complete | fail
  const [locationMsg, setLocationMsg] = useState("");
  const [coords, setCoords] = useState(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(riyadhSeconds());

  useEffect(() => {
    api(`/tasks/${id}`).then(setData).catch((err) => setError(err.message));
  }, [id]);

  const status = data?.task.myAssignment?.status;

  // Break timer ticks only while on break
  useEffect(() => {
    if (status !== "On break") return;
    const timer = setInterval(() => setNow(riyadhSeconds()), 1000);
    return () => clearInterval(timer);
  }, [status]);

  if (error) return <><PageTitle title="Assignment details" /><Banner type="danger">{error}</Banner></>;
  if (!data) return <><PageTitle title="Assignment details" /><p>Loading...</p></>;

  const { task, weather, ready } = data;
  const mine = task.myAssignment;
  const site = task.site;
  const openBreak = mine.breaks.find((b) => !b.end);

  const closeModal = () => { setModal(null); setReason(""); setFieldError(""); };

  // Sends one action to the API and shows the updated task
  const act = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      const res = await api(`/tasks/${id}/${path}`, { method: "POST", body });
      setData({ ...data, task: res.task });
      setMessage(res.message);
      setNow(riyadhSeconds());
      closeModal();
    } finally {
      setBusy(false);
    }
  };

  // Shows a server error either inside the open modal or as a page banner
  const run = (fn) => fn().catch((err) => {
    if (modal) return setFieldError(err.details[0]?.message || err.message);
    setMessage("");
    setError(err.message);
  });

  const checkIn = () => run(async () => {
    const location = await getLocation();
    setCoords(location);
    try {
      await act("check-in", location || {});
    } catch (err) {
      // Outside the 300 m radius: ask for a reason and send again
      if (err.status !== 409 || !err.details.length) throw err;
      setLocationMsg(err.message);
      setModal("location");
    }
  });

  const openLocationException = async () => {
    setCoords(await getLocation());
    setLocationMsg("Checking in away from the site is flagged for your supervisor.");
    setModal("location");
  };

  const confirmLocation = () => {
    if (!reason.trim()) return setFieldError("A reason is required to check in outside the radius");
    run(() => act("check-in", { ...(coords || {}), reason }));
  };

  const fail = () => {
    if (!reason.trim()) return setFieldError("A reason is required");
    run(() => act("incomplete", { reason }));
  };

  return (
    <div>
      <PageTitle title={status === "On break" ? "Break in progress" : "Assignment details"} />
      {status === "On break" && <Banner>You are on break. Outdoor work has not resumed.</Banner>}
      {message && <Banner type="success">{message}</Banner>}
      {error && <Banner type="danger">{error}</Banner>}

      <div className="card">
        <div className="row">
          <div style={{ flex: 2 }}>
            <h2>{task.name}</h2>
            <p>{site.name} | {site.project} Project | {task.start}-{task.end}</p>
            <p className="big">My status: <Badge kind={status} /></p>
            {openBreak && <p className="big">Break started {openBreak.start} / Elapsed {fmt(Math.max(0, now - toSeconds(openBreak.start)))}</p>}
            {task.instructions && <p>Instructions: {task.instructions}</p>}
            <p>{weather ? <><Badge kind={weather.level} /> HI {weather.heatIndex} C</> : "No weather data"} / {readinessText(ready)}</p>
            <p>Check-in window {task.checkInWindow.from}-{task.checkInWindow.to}</p>
            {mine.checkIn?.time && <p>Check-in {mine.checkIn.time} / Previous breaks {mine.breaks.filter((b) => b.end).length}</p>}
            <div className="actions">
              <button className="btn" onClick={() => navigate("/conditions")}>View Conditions</button>
              <button className="btn" onClick={() => navigate("/report-incident")}>Report Incident</button>
            </div>
          </div>
          <div className="card muted" style={{ flex: 1, marginBottom: 0 }}>
            <h3>Schematic site map</h3>
            <p className="big">{site.name}</p>
            <p>{site.location.lat.toFixed(3)} N, {site.location.lng.toFixed(3)} E</p>
            <small className="hint">Location is read only when you check in.</small>
          </div>
        </div>
      </div>

      <div className="actions">
        {status === "Scheduled" && (
          <>
            <button className="btn btn-primary" onClick={checkIn} disabled={busy}>Check In</button>
            <button className="btn" onClick={openLocationException} disabled={busy}>Location exception</button>
          </>
        )}
        {status === "In progress" && (
          <>
            <button className="btn btn-primary" onClick={() => run(() => act("breaks/start"))} disabled={busy}>Start Break</button>
            <button className="btn" onClick={() => setModal("complete")}>Mark Complete</button>
            <button className="btn" onClick={() => setModal("fail")}>Couldn't finish</button>
          </>
        )}
        {status === "On break" && (
          <>
            <button className="btn btn-primary" onClick={() => run(() => act("breaks/end"))} disabled={busy}>End Break</button>
            <button className="btn" onClick={() => setModal("complete")}>Mark Complete</button>
          </>
        )}
        <button className="btn" onClick={() => navigate("/my-day")}>Back to My Day</button>
      </div>

      {modal === "location" && (
        <Modal title="Outside the worksite radius" onClose={closeModal}>
          <Banner type="warning">{locationMsg} Check-ins are expected within 300 m.</Banner>
          <Field label="Reason *" error={fieldError}>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <div className="actions">
            <button className="btn btn-primary" onClick={confirmLocation} disabled={busy}>Check in anyway</button>
            <button className="btn" onClick={closeModal}>Cancel</button>
          </div>
        </Modal>
      )}

      {modal === "complete" && (
        <Modal title="Complete your assignment" onClose={closeModal}>
          <p>{task.name} / {site.name}</p>
          <p>Any open break closes at the same completion time.</p>
          <Field label="Completion note (optional)" error={fieldError}>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="actions">
            <button className="btn btn-primary" onClick={() => run(() => act("complete", { note }))} disabled={busy}>Confirm completion</button>
            <button className="btn" onClick={closeModal}>Cancel</button>
          </div>
        </Modal>
      )}

      {modal === "fail" && (
        <Modal title="Couldn't finish" onClose={closeModal}>
          <Field label="Reason *" error={fieldError}>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Select a reason</option>
              <option>Heat conditions</option>
              <option>Missing equipment</option>
              <option>Site access issue</option>
              <option>Other</option>
            </select>
          </Field>
          <div className="actions">
            <button className="btn btn-danger" onClick={fail} disabled={busy}>Mark Incomplete</button>
            <button className="btn" onClick={closeModal}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

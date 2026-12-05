import { useEffect, useState } from "react";
import { api, fieldErrors } from "../../api";
import { useAuth } from "../../AuthContext";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Modal from "../../components/Modal";
import Field from "../../components/Field";

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`);
const emptyForm = { id: "", name: "", start: "", end: "", workers: [], highRiskReason: "" };
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dayLabel = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
});
const LEVELS = ["Low", "Caution", "High", "Extreme"];

// FR-SV3 weekly shift planner with restricted and high-risk checks
export default function ShiftPlanner() {
  const { user } = useAuth();
  const [today] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: user.company.timezone }));
  const monday = addDays(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const [tasks, setTasks] = useState([]);
  const [worksites, setWorksites] = useState([]);
  const [members, setMembers] = useState([]);
  const [siteId, setSiteId] = useState("");
  const [week, setWeek] = useState(0);
  const [forecast, setForecast] = useState(null);
  const [reload, setReload] = useState(0);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [message, setMessage] = useState("");

  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, week * 7 + i));
  const from = days[0];
  const to = days[6];
  const site = worksites.find((s) => s.id === siteId);
  const formSite = worksites.find((s) => s.id === form?.worksite);
  const workers = members.filter((worker) => formSite?.workers.includes(worker.id));
  const siteForecast = forecast?.worksite === siteId ? forecast : null;
  const forecastHours = siteForecast?.hourly || [];
  const preview = form?.worksite === siteId && form.start && form.end
    ? forecastHours.filter(({ time }) => time.startsWith(`${form.date}T`)
      && time.slice(11, 13) >= form.start.slice(0, 2) && time.slice(11, 16) < form.end)
      .sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))[0]
    : null;
  const level = preview?.level;

  useEffect(() => {
    Promise.all([api("/worksites"), api("/worksites/workers")]).then(([sites, workers]) => {
      setWorksites(sites);
      setMembers(workers);
      setSiteId(sites[0]?.id || "");
    }).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    api(`/tasks?site=${siteId}&from=${from}&to=${to}`).then((list) => {
      if (active) setTasks(list);
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [siteId, from, to, reload]);

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    api(`/weather/${siteId}/forecast`).then((data) => {
      if (active) setForecast(data);
    }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [siteId, reload]);

  const set = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value, ...(name === "worksite" && { workers: [] }) });
    setErrors({});
    setFormError("");
  };
  const toggleWorker = (id) =>
    setForm({ ...form, workers: form.workers.includes(id) ? form.workers.filter((w) => w !== id) : [...form.workers, id] });

  const open = (values) => {
    setForm(values);
    setErrors({});
    setFormError("");
    setConfirmCancel(false);
  };
  const openNew = (date = today, start = "") => open({ ...emptyForm, worksite: siteId, date, start });

  const openTask = (t) => {
    const started = t.assignments.find(({ status }) => !["Scheduled", "Missed"].includes(status));
    if (started) return setError(`${t.name} is ${started.status.toLowerCase()} and cannot be moved.`);
    open({ ...t, workers: t.assignments.map(({ worker }) => worker), highRiskReason: t.highRiskReason || "" });
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError("");
    try {
      const { id, name, worksite, date, start, end, workers, highRiskReason } = form;
      const task = await api(id ? `/tasks/${id}` : "/tasks", {
        method: id ? "PATCH" : "POST", body: { name, worksite, date, start, end, workers, highRiskReason },
      });
      setMessage(`${id ? "Task updated" : "Task scheduled"}. Assigned workers notified.${task.forecastLevel === "Caution" ? " Forecast risk: Caution." : ""}`);
      setReload((count) => count + 1);
      setError("");
      setForm(null);
    } catch (err) {
      setErrors(fieldErrors(err));
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancelTask = async () => {
    setBusy(true);
    setFormError("");
    try {
      await api(`/tasks/${form.id}`, { method: "DELETE" });
      setTasks((list) => list.filter((task) => task.id !== form.id));
      setMessage("Task cancelled, assigned workers notified.");
      setForm(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageTitle title="Shift Planner" />
      {message && <Banner type="success">{message}</Banner>}
      {error && <Banner type="danger">{error}</Banner>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <Field label="Worksite">
          <select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
            {!worksites.length && <option value="">No active worksites</option>}
            {worksites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <div className="actions" style={{ margin: "0 0 18px", justifyContent: "flex-end" }}>
          <button className="btn" onClick={() => setWeek(week - 1)}>Previous week</button>
          <button className="btn" onClick={() => setWeek(week + 1)}>Next week</button>
          <button className="btn btn-primary" disabled={!site} onClick={() => openNew(week > 0 ? from : today)}>New Task</button>
        </div>
      </div>

      {site && <div className="card">
        <h2>Week {dayLabel(from)} – {dayLabel(to)} / {site.name}</h2>
        <div className="table-wrap">
          <table className="planner">
            <thead>
              <tr><th></th>{days.map((d) => <th key={d}>{dayLabel(d)}</th>)}</tr>
            </thead>
            <tbody>
              {HOURS.map((h) => (
                <tr key={h}>
                  <td className="hour">{h}</td>
                  {days.map((d) => {
                    const period = `${h.slice(0, 2)}:59`;
                    const restricted = siteForecast?.restrictedPeriods.some((p) =>
                      p.startDate <= d && d <= p.endDate && h < p.dailyEnd && period >= p.dailyStart);
                    const hour = forecastHours.find(({ time }) => time === `${d}T${h}`);
                    const hot = ["High", "Extreme"].includes(hour?.level);
                    return (
                      <td key={d} className={`slot ${restricted ? "restricted" : hot ? "hot" : ""}`}
                        onClick={() => d >= today && !restricted && openNew(d, h)}>
                        {restricted ? <small>Restricted</small> : hot && <small>{hour.level}</small>}
                        {tasks.filter((t) => t.worksite === siteId && t.date === d && t.start.slice(0, 2) === h.slice(0, 2)).map((t) => (
                          <button key={t.id} className="chip" onClick={(e) => { e.stopPropagation(); openTask(t); }}>
                            {t.name} ({t.start}–{t.end}) / {t.assignments.length} worker(s)
                          </button>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Grey slots are restricted and tinted slots are forecast High or Extreme. Shading uses the available forecast.</p>
      </div>}

      {form && (
        <Modal title={form.id ? "Edit task" : "New task"} onClose={() => setForm(null)}>
          <form onSubmit={save} noValidate>
            {formError && <Banner type="danger">{formError}</Banner>}
            {level === "High" && <Banner type="warning">Forecast heat index {preview.heatIndex} °C / High risk. A reason is required.</Banner>}
            {level === "Caution" && <Banner type="warning">Forecast heat index {preview.heatIndex} °C / Caution.</Banner>}
            <Field label="Task name *" error={errors.name}>
              <input name="name" value={form.name} onChange={set} />
            </Field>
            <div className="grid-2">
              <Field label="Worksite *">
                <select name="worksite" value={form.worksite} onChange={set}>
                  {worksites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </Field>
              <Field label="Date *" error={errors.date}>
                <input name="date" type="date" value={form.date} onChange={set} />
              </Field>
              <Field label="Start time *" error={errors.start}>
                <input name="start" type="time" value={form.start} onChange={set} />
              </Field>
              <Field label="End time *" error={errors.end}>
                <input name="end" type="time" value={form.end} onChange={set} />
              </Field>
            </div>
            <Field label="Assigned workers *" error={errors.workers}>
              <div className="check-list">
                {workers.map((w) => (
                  <label key={w.id} className="check-row" style={{ justifyContent: "flex-start" }}>
                    <input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={form.workers.includes(w.id)} onChange={() => toggleWorker(w.id)} />
                    {w.name}
                  </label>
                ))}
              </div>
            </Field>
            {(level === "High" || errors.highRiskReason || form.highRiskReason) && (
              <Field label="Reason for scheduling at High risk *" error={errors.highRiskReason}>
                <textarea name="highRiskReason" value={form.highRiskReason} onChange={(e) => setForm({ ...form, highRiskReason: e.target.value })} />
              </Field>
            )}
            <div className="actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>{form.id ? "Save changes" : "Save task"}</button>
              {form.id && <button className="btn btn-danger" type="button" disabled={busy} onClick={() => setConfirmCancel(true)}>Cancel task</button>}
              <button className="btn" type="button" onClick={() => setForm(null)}>Close</button>
            </div>
            {confirmCancel && (
              <Banner type="danger">
                Cancel "{form.name}" on {form.date}? Assigned workers will be notified.{" "}
                <button className="btn btn-danger" type="button" disabled={busy} onClick={cancelTask}>Yes, cancel task</button>
              </Banner>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}

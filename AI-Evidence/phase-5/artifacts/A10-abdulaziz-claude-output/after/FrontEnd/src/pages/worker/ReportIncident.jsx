import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { api, fieldErrors } from "../../api";
import PageTitle from "../../components/PageTitle";
import Field from "../../components/Field";
import Banner from "../../components/Banner";

const incidentTypes = ["Heat-related", "Injury", "Equipment failure", "Missing water or shade", "Other"];

// FR-W5 report a safety incident (also used by supervisors from the incidents page)
export default function ReportIncident() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isWorker = user.role === "worker";
  const [sites, setSites] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [today, setToday] = useState("");
  const [form, setForm] = useState({ siteId: "", taskId: "", type: "", description: "" });
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  // Workers report for the site of their day; supervisors pick any active site
  useEffect(() => {
    const load = isWorker
      ? api("/my/day").then((day) => {
        setSites(day.site ? [day.site] : []);
        setTasks(day.tasks.map((t) => ({ ...t, siteId: t.site.id })));
        setForm((f) => ({ ...f, siteId: day.site?.id || "" }));
      })
      : api("/worksites").then((list) => {
        setSites(list);
        setToday(new Date().toLocaleDateString("en-CA", { timeZone: user.company?.timezone || "Asia/Riyadh" }));
        setForm((f) => ({ ...f, siteId: list[0]?.id || "" }));
      });
    load.catch((err) => setErrors({ form: err.message }));
  }, [isWorker, user.company]);

  // Supervisors see today's tasks of the chosen site
  useEffect(() => {
    if (isWorker || !form.siteId || !today) return;
    api(`/tasks?site=${form.siteId}&from=${today}&to=${today}`)
      .then((list) => setTasks(list.map((t) => ({ ...t, siteId: form.siteId }))))
      .catch(() => setTasks([]));
  }, [isWorker, form.siteId, today]);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value, ...(e.target.name === "siteId" && { taskId: "" }) });
  const siteTasks = tasks.filter((t) => t.siteId === form.siteId);

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.siteId) err.siteId = "Worksite is required";
    if (!form.type) err.type = "Incident type is required";
    if (!form.description.trim()) err.description = "Description is required";
    if (photo && !["image/jpeg", "image/png"].includes(photo.type)) err.photo = "Photo must be JPG or PNG";
    if (photo && photo.size > 5 * 1024 * 1024) err.photo = "Photo must be 5 MB or smaller";
    setErrors(err);
    if (Object.keys(err).length) return;

    // Sent as multipart so the optional photo travels with the fields
    const body = new FormData();
    body.append("worksite", form.siteId);
    if (form.taskId) body.append("task", form.taskId);
    body.append("type", form.type);
    body.append("description", form.description.trim());
    if (photo) body.append("photo", photo);

    setBusy(true);
    try {
      const result = await api("/incidents", { method: "POST", body });
      setDone(result.message);
    } catch (error) {
      const fields = fieldErrors(error, { worksite: "siteId", task: "taskId" });
      setErrors(Object.keys(fields).length ? fields : { form: error.message });
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div>
        <PageTitle title="Report incident" />
        <Banner type="success">{done}</Banner>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn" onClick={() => { setDone(""); setForm({ ...form, type: "", description: "" }); setPhoto(null); }}>Report another</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageTitle title="Report incident" />
      {errors.form && <Banner type="danger">{errors.form}</Banner>}
      {isWorker && sites.length === 0 && !errors.form && <Banner type="warning">You are not assigned to a worksite yet. Ask your supervisor.</Banner>}
      <div className="grid-2">
        <Field label="Worksite *" error={errors.siteId}>
          <select name="siteId" value={form.siteId} onChange={set}>
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Task (optional)" error={errors.taskId}>
          <select name="taskId" value={form.taskId} onChange={set}>
            <option value="">None</option>
            {siteTasks.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.start}-{t.end})</option>)}
          </select>
        </Field>
        <Field label="Incident type *" error={errors.type}>
          <select name="type" value={form.type} onChange={set}>
            <option value="">Select a type</option>
            {incidentTypes.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="One photo (optional)" error={errors.photo}>
          <input type="file" accept="image/jpeg,image/png" onChange={(e) => setPhoto(e.target.files[0] || null)} />
        </Field>
      </div>
      <Field label="Description *" error={errors.description}>
        <textarea name="description" value={form.description} maxLength={1000} onChange={set} />
      </Field>
      <p className="hint">JPG or PNG, maximum 5 MB. Date, reporter and available weather snapshot are added automatically.</p>
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>Submit incident</button>
        <button className="btn" type="button" onClick={() => navigate(-1)}>Cancel</button>
      </div>
      <p>Reporting remains available while outdoor work is paused.</p>
    </form>
  );
}

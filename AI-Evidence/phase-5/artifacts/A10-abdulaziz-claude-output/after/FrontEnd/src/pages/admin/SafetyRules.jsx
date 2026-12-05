import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, fieldErrors } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Modal from "../../components/Modal";
import Field from "../../components/Field";

const emptyPeriod = { startDate: "", endDate: "", dailyStart: "", dailyEnd: "" };
const PERIOD_FIELDS = Object.keys(emptyPeriod);

// Form values from the saved rules; the company may have one extra restricted period
const toForm = (rules) => ({
  caution: String(rules.caution), high: String(rules.high), extreme: String(rules.extreme),
  ...(rules.restrictedPeriods[0] || emptyPeriod),
});

const toBody = (form) => ({
  caution: Number(form.caution), high: Number(form.high), extreme: Number(form.extreme),
  restrictedPeriods: PERIOD_FIELDS.some((k) => form[k]) ? [Object.fromEntries(PERIOD_FIELDS.map((k) => [k, form[k]]))] : [],
});

// Server errors for restrictedPeriods[0].startDate become startDate
const toFieldErrors = (err) =>
  Object.fromEntries(Object.entries(fieldErrors(err)).map(([k, v]) => [k.replace(/^restrictedPeriods\[0\]\./, ""), v]));

const pretty = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function ConflictList({ tasks }) {
  return tasks.map((t, i) => (
    <span key={t.id}>{i > 0 && ", "}<Link to="/planner">{t.name} at {t.site} ({t.date} {t.start}-{t.end})</Link></span>
  ));
}

// FR-A2 configure heat-risk thresholds and company restricted periods
export default function SafetyRules() {
  const [rules, setRules] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [preview, setPreview] = useState(null);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/rules")
      .then((data) => { setRules(data); setForm(toForm(data)); })
      .catch((err) => setErrors({ form: err.message }));
  }, []);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const err = {};
    const [c, h, x] = [form.caution, form.high, form.extreme].map(Number);
    ["caution", "high", "extreme"].forEach((k) => { if (form[k] === "" || isNaN(Number(form[k]))) err[k] = "Enter a number"; });
    if (!err.caution && !err.high && !(c < h)) err.high = "High must be greater than Caution";
    if (!err.high && !err.extreme && !(h < x)) err.extreme = "Extreme must be greater than High";
    // The company period is optional, but if one field is filled all four are needed
    if (PERIOD_FIELDS.some((k) => form[k])) {
      if (!form.startDate) err.startDate = "Start date is required";
      if (!form.endDate || form.endDate < form.startDate) err.endDate = "End date must be on or after start date";
      if (!form.dailyStart) err.dailyStart = "Daily start is required";
      if (!form.dailyEnd || form.dailyEnd <= form.dailyStart) err.dailyEnd = "Daily end must be after daily start";
    }
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // The server lists the scheduled tasks that the new rules would conflict with, without saving
  const openPreview = async (e) => {
    e.preventDefault();
    setSaved(null);
    if (!validate()) return;
    setBusy(true);
    try {
      setPreview(await api("/rules?dryRun=true", { method: "PUT", body: toBody(form) }));
    } catch (err) {
      setErrors({ form: err.message, ...toFieldErrors(err) });
    } finally {
      setBusy(false);
    }
  };

  const confirmSave = async () => {
    setBusy(true);
    try {
      const result = await api("/rules", { method: "PUT", body: toBody(form) });
      setRules(result.rules);
      setForm(toForm(result.rules));
      setSaved(result.conflicts);
      setPreview(null);
    } catch (err) {
      setErrors({ form: err.message, ...toFieldErrors(err) });
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  if (!form) {
    return (
      <div>
        <PageTitle title="Safety Rules" />
        {errors.form && <Banner type="danger">{errors.form}</Banner>}
      </div>
    );
  }

  const m = rules.mandatory;

  return (
    <div>
      <PageTitle title="Safety Rules" />
      <Banner type="info">Mandatory {m.startDate.slice(0, 4)} baseline: {pretty(m.startDate)}-{pretty(m.endDate)}, {m.dailyStart}-{m.dailyEnd} daily. Read only.</Banner>
      {errors.form && <Banner type="danger">{errors.form}</Banner>}
      {saved && (
        <Banner type={saved.length ? "warning" : "success"}>
          {saved.length ? (
            <>Rules updated, {saved.length} scheduled task{saved.length > 1 ? "s" : ""} now conflict: <ConflictList tasks={saved} />. Supervisors have been notified.</>
          ) : (
            "Rules updated, no scheduled tasks conflict. Supervisors have been notified."
          )}
        </Banner>
      )}

      <form onSubmit={openPreview} noValidate>
        <div className="grid-3">
          <Field label="Caution starts at C" error={errors.caution}>
            <input name="caution" type="number" value={form.caution} onChange={set} />
          </Field>
          <Field label="High starts at C" error={errors.high}>
            <input name="high" type="number" value={form.high} onChange={set} />
          </Field>
          <Field label="Extreme starts at C" error={errors.extreme}>
            <input name="extreme" type="number" value={form.extreme} onChange={set} />
          </Field>
        </div>

        <div className="grid-4">
          <Field label="Company rule start date" error={errors.startDate}>
            <input name="startDate" type="date" value={form.startDate} onChange={set} />
          </Field>
          <Field label="End date" error={errors.endDate}>
            <input name="endDate" type="date" value={form.endDate} onChange={set} />
          </Field>
          <Field label="Daily start" error={errors.dailyStart}>
            <input name="dailyStart" type="time" value={form.dailyStart} onChange={set} />
          </Field>
          <Field label="Daily end" error={errors.dailyEnd}>
            <input name="dailyEnd" type="time" value={form.dailyEnd} onChange={set} />
          </Field>
        </div>

        <p>Additional company rules may tighten restrictions; mandatory baseline cannot be weakened. Leave the four period fields empty for no company period.</p>
        <p className="hint">Low &lt; Caution; Caution &lt;= HI &lt; High; High &lt;= HI &lt; Extreme; Extreme &gt;= threshold.</p>

        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={busy}>Preview and save</button>
        </div>
      </form>

      {preview && (
        <Modal title="Preview rule changes" onClose={() => setPreview(null)}>
          <p>Thresholds: Caution {form.caution} C / High {form.high} C / Extreme {form.extreme} C</p>
          <p>
            Company restriction: {form.startDate ? `${form.startDate} to ${form.endDate}, ${form.dailyStart}-${form.dailyEnd} daily` : "none"}
          </p>
          {preview.conflicts.length ? (
            <Banner type="warning">
              {preview.conflicts.length} scheduled task{preview.conflicts.length > 1 ? "s" : ""} will conflict: <ConflictList tasks={preview.conflicts} />
            </Banner>
          ) : (
            <Banner type="info">No scheduled tasks conflict with these rules.</Banner>
          )}
          <div className="actions">
            <button className="btn btn-primary" onClick={confirmSave} disabled={busy}>Save rules</button>
            <button className="btn" onClick={() => setPreview(null)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

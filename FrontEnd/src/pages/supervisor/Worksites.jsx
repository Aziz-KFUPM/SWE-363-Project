import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { api, fieldErrors } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Field from "../../components/Field";

const emptyForm = { id: "", name: "", project: "", address: "", lat: "", lng: "", workers: [] };

function SiteMap({ lat, lng, onPick }) {
  const container = useRef(null);
  const map = useRef(null);
  const pin = useRef(null);
  const valid = lat !== "" && lng !== "" && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180;
  const [center] = useState(() => valid ? [Number(lat), Number(lng)] : [26.42, 50.09]);

  useEffect(() => {
    const view = L.map(container.current).setView(center, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(view);
    view.on("click", ({ latlng }) => onPick(latlng));
    map.current = view;
    return () => view.remove();
  }, [center, onPick]);

  useEffect(() => {
    if (pin.current) pin.current.remove();
    pin.current = valid ? L.circleMarker([Number(lat), Number(lng)]).addTo(map.current) : null;
  }, [lat, lng, valid]);

  return <div ref={container} style={{ height: 240, isolation: "isolate" }} aria-label="Map for picking a worksite location" />;
}

// FR-SV1 manage worksites
export default function Worksites() {
  const [sites, setSites] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // form | delete
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [futureTasks, setFutureTasks] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    Promise.all([api("/worksites"), api("/worksites/workers")]).then(([list, members]) => {
      setSites(list);
      setWorkers(members);
      setSelected(list[0]?.id || "");
    }).catch((err) => setError(err.message));
  }, []);

  const site = sites.find((s) => s.id === selected);
  const shown = sites.filter((s) => (s.name + s.project).toLowerCase().includes(search.toLowerCase()));

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleWorker = (id) =>
    setForm({ ...form, workers: form.workers.includes(id) ? form.workers.filter((w) => w !== id) : [...form.workers, id] });

  const openForm = (values) => {
    setForm(values);
    setShowMap(false);
    setErrors({});
    setError("");
    setModal("form");
  };
  const openEdit = () => openForm({
    ...emptyForm, ...site, ...site.location, project: site.project || "", address: site.location.address || "",
    workers: site.workers.filter((id) => workers.some((worker) => worker.id === id)),
  });
  const pickLocation = useCallback(({ lat, lng }) => {
    setForm((values) => ({ ...values, lat: lat.toFixed(6), lng: lng.toFixed(6) }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError("");
    try {
      const { id, name, project, lat, lng, address, workers } = form;
      const saved = await api(id ? `/worksites/${id}` : "/worksites", {
        method: id ? "PATCH" : "POST",
        body: { name, project, location: { lat: lat === "" ? null : Number(lat), lng: lng === "" ? null : Number(lng), address }, workers },
      });
      setSites((list) => id ? list.map((item) => item.id === id ? saved : item) : [...list, saved]);
      setSelected(saved.id);
      setMessage(id ? "Worksite updated" : "Worksite created");
      setModal(null);
    } catch (err) {
      setErrors(fieldErrors(err, { "location.lat": "lat", "location.lng": "lng", "location.address": "address" }));
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    setBusy(true);
    setError("");
    try {
      const details = await api(`/worksites/${site.id}`);
      setFutureTasks(details.futureTasks);
      setModal("delete");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      const { cancelledTasks } = await api(`/worksites/${site.id}`, { method: "DELETE" });
      const remaining = sites.filter((item) => item.id !== site.id);
      setSites(remaining);
      setSelected(remaining[0]?.id || "");
      setMessage(`${site.name} deleted${cancelledTasks ? `, ${cancelledTasks} future task(s) cancelled` : ""}`);
      setModal(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageTitle title="Worksites" />
      {message && <Banner type="success">{message}</Banner>}
      {error && !modal && <Banner type="danger">{error}</Banner>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <div className="actions" style={{ margin: 0 }}>
          <button className="btn btn-primary" disabled={busy} onClick={() => openForm(emptyForm)}>Add Worksite</button>
        </div>
        <Field label="Search site or project">
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </Field>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Worksite</th><th>Project</th><th>Members</th><th>Location</th><th>Status</th></tr>
          </thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.id} className="clickable" onClick={() => !busy && setSelected(s.id)} style={{ fontWeight: s.id === selected ? 700 : 400 }}>
                <td>{s.name}</td>
                <td>{s.project}</td>
                <td>{s.workers.length} workers</td>
                <td>{s.location.address || `${s.location.lat}, ${s.location.lng}`}</td>
                <td><Badge kind={s.status} /></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="5">No worksites match your search.</td></tr>}
          </tbody>
        </table>
      </div>

      {site && (
        <div className="actions">
          <button className="btn" disabled={busy} onClick={openEdit}>Edit {site.name}</button>
          <button className="btn btn-danger" disabled={busy} onClick={confirmDelete}>Delete {site.name}</button>
        </div>
      )}
      <p>Click a row to select it. Deleted sites keep their past checklists, incidents and task records.</p>

      {modal === "form" && (
        <Modal title={form.id ? "Edit worksite" : "Add worksite"} onClose={() => setModal(null)}>
          <form onSubmit={save} noValidate>
            {error && <Banner type="danger">{error}</Banner>}
            <Field label="Site name *" error={errors.name}>
              <input name="name" value={form.name} onChange={set} />
            </Field>
            <Field label="Project name">
              <input name="project" value={form.project} onChange={set} />
            </Field>
            <Field label="Address (optional)" error={errors.address}>
              <input name="address" value={form.address} onChange={set} />
            </Field>
            <div className="grid-2">
              <Field label="Latitude *" error={errors.lat}>
                <input name="lat" type="number" step="any" value={form.lat} onChange={set} />
              </Field>
              <Field label="Longitude *" error={errors.lng}>
                <input name="lng" type="number" step="any" value={form.lng} onChange={set} />
              </Field>
            </div>
            <div className="actions">
              <button className="btn" type="button" onClick={() => setShowMap(!showMap)}>{showMap ? "Hide map" : "Pick on map"}</button>
            </div>
            {showMap && <SiteMap lat={form.lat} lng={form.lng} onPick={pickLocation} />}
            <Field label="Assigned workers">
              <div className="check-list">
                {workers.map((w) => (
                  <label key={w.id} className="check-row" style={{ justifyContent: "flex-start" }}>
                    <input type="checkbox" style={{ width: "auto", minHeight: 0 }} checked={form.workers.includes(w.id)} onChange={() => toggleWorker(w.id)} />
                    {w.name}
                  </label>
                ))}
              </div>
            </Field>
            <div className="actions">
              <button className="btn btn-primary" type="submit" disabled={busy}>Save</button>
              <button className="btn" type="button" onClick={() => setModal(null)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "delete" && (
        <Modal title={`Delete ${site.name}?`} onClose={() => setModal(null)}>
          {error && <Banner type="danger">{error}</Banner>}
          {futureTasks > 0 ? (
            <Banner type="warning">This site has {futureTasks} future task(s). Confirming will cancel them and notify the assigned workers.</Banner>
          ) : (
            <p>This site has no future tasks.</p>
          )}
          <div className="actions">
            <button className="btn btn-danger" disabled={busy} onClick={remove}>Confirm delete</button>
            <button className="btn" onClick={() => setModal(null)}>Cancel</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

import path from "node:path";
import Incident from "../models/Incident.js";
import Task from "../models/Task.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { UPLOAD_DIR } from "../middleware/upload.js";
import { audit } from "../services/audit.js";
import { notify, supervisorIds } from "../services/notify.js";
import { dateRange, localStamp } from "../services/period.js";
import { latestWeather } from "../services/workday.js";

const POPULATE = [
  { path: "worksite", select: "name project" },
  { path: "task", select: "name date start end" },
  { path: "reporter", select: "name role" },
  { path: "notes.by", select: "name" },
];

// Shape sent to the screens: local date and time, and a photo link instead of the file path
function incidentView(incident, timeZone) {
  const { photo, ...rest } = incident.toJSON();
  return {
    ...rest,
    reported: localStamp(incident.createdAt, timeZone),
    photo: photo?.path ? { url: `/api/incidents/${incident.id}/photo`, mimetype: photo.mimetype, size: photo.size } : null,
  };
}

async function loadIncident(req) {
  const incident = await Incident.findOne({ _id: req.params.id, company: req.user.company._id }).populate(POPULATE);
  if (!incident) throw new AppError(404, "Incident not found");
  return incident;
}

// Next reference for the company, e.g. INC-018 after INC-017
async function nextRef(company) {
  const [last] = await Incident.aggregate([
    { $match: { company } },
    { $project: { n: { $toInt: { $substrCP: ["$ref", 4, 10] } } } },
    { $sort: { n: -1 } },
    { $limit: 1 },
  ]);
  return `INC-${String((last?.n || 0) + 1).padStart(3, "0")}`;
}

// GET /api/incidents?site=&status=&from=&to= – FR-SV6, newest first
export async function listIncidents(req, res) {
  const company = req.user.company._id;
  const { site, status, from, to } = req.query;
  const created = dateRange(from, to, req.user.company.timezone);
  const incidents = await Incident.find({
    company,
    ...(site && { worksite: site }),
    ...(status && { status }),
    ...(created && { createdAt: created }),
  }).sort({ createdAt: -1 }).populate(POPULATE);
  res.json(incidents.map((i) => incidentView(i, req.user.company.timezone)));
}

// POST /api/incidents – FR-W5: any user; adds the site's latest weather and notifies supervisors
export async function createIncident(req, res) {
  const company = req.user.company._id;
  const { worksite: siteId, task: taskId, type, description } = req.body;

  const site = await Worksite.findOne({ _id: siteId, company, status: "Active" });
  if (!site) throw new AppError(404, "Worksite not found", [{ field: "worksite", message: "Select an active worksite" }]);
  if (taskId && !(await Task.exists({ _id: taskId, company, worksite: site._id }))) {
    throw new AppError(404, "Task not found at this worksite", [{ field: "task", message: "Select a task at this worksite" }]);
  }

  const weather = await latestWeather(site._id);
  const photo = req.file && { path: path.basename(req.file.path), mimetype: req.file.mimetype, size: req.file.size };
  const values = {
    company, worksite: site._id, task: taskId || undefined, reporter: req.user._id, type, description, photo,
    weather: weather ? { heatIndex: weather.heatIndex, level: weather.level, fetchedAt: weather.fetchedAt } : undefined,
  };

  // Two reports at the same moment can pick the same reference; the unique index rejects one, so try again
  let incident;
  for (let attempt = 0; !incident; attempt += 1) {
    try {
      incident = await Incident.create({ ...values, ref: await nextRef(company) });
    } catch (err) {
      if (err.code !== 11000 || attempt === 2) throw err;
    }
  }

  await notify(company, await supervisorIds(company), "incident", `${incident.ref}: ${type} reported at ${site.name}`, "/incidents");
  await incident.populate(POPULATE);
  res.status(201).json({ message: `Incident ${incident.ref} reported. Your supervisor has been notified.`, incident: incidentView(incident, req.user.company.timezone) });
}

// GET /api/incidents/:id – FR-SV6 details with the notes history
export async function getIncident(req, res) {
  res.json(incidentView(await loadIncident(req), req.user.company.timezone));
}

// GET /api/incidents/:id/photo – the photo is only served to logged-in supervisors of the same company
export async function getPhoto(req, res) {
  const incident = await Incident.findOne({ _id: req.params.id, company: req.user.company._id }).select("photo");
  if (!incident?.photo?.path) throw new AppError(404, "Photo not found");
  res.type(incident.photo.mimetype).sendFile(path.join(UPLOAD_DIR, path.basename(incident.photo.path)), (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: { message: "Photo not found" } });
  });
}

// POST /api/incidents/:id/notes – FR-SV6 action note; notes are never edited or removed
export async function addNote(req, res) {
  const incident = await loadIncident(req);
  if (incident.status === "Resolved") throw new AppError(409, "This incident is already resolved");
  incident.notes.push({ by: req.user._id, text: req.body.text });
  await incident.save();
  await incident.populate(POPULATE);
  res.status(201).json(incidentView(incident, req.user.company.timezone));
}

// PATCH /api/incidents/:id/status – Open → In review → Resolved; Resolved needs the action taken
export async function updateStatus(req, res) {
  const { status, note } = req.body;
  const incident = await loadIncident(req);
  if (incident.status === "Resolved") throw new AppError(409, "This incident is already resolved");
  if (incident.status === status) throw new AppError(409, `This incident is already ${status.toLowerCase()}`);

  incident.status = status;
  incident.notes.push({ by: req.user._id, text: note || `Status changed to ${status}`, status });
  if (status === "Resolved") incident.resolvedAt = new Date();
  await incident.save();

  await audit(req.user, status === "Resolved" ? "incident.resolve" : "incident.review", { type: "Incident", id: incident._id }, { ref: incident.ref, note });
  if (status === "Resolved") {
    const link = incident.reporter.role === "worker" ? "/my-day" : "/incidents";
    await notify(incident.company, [incident.reporter._id], "incident", `${incident.ref} was resolved: ${note}`.slice(0, 300), link);
  }
  await incident.populate(POPULATE);
  res.json(incidentView(incident, req.user.company.timezone));
}

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { api } from "../api";
import PageTitle from "../components/PageTitle";
import Banner from "../components/Banner";

// Pages each role may open from a notification
const allowed = {
  worker: ["/my-day", "/conditions", "/report-incident"],
  supervisor: ["/dashboard", "/worksites", "/planner", "/checklist", "/live-board", "/incidents", "/reports", "/report-incident"],
  admin: ["/users", "/safety-rules"],
};

const destinations = {
  "/my-day": "My Day", "/dashboard": "Risk dashboard", "/planner": "Shift planner", "/live-board": "Live Board",
  "/incidents": "Incidents", "/checklist": "Checklist", "/safety-rules": "Safety rules", "/users": "Users",
};

// Tell the header to reload its unread count
const changed = () => window.dispatchEvent(new Event("notifications-changed"));

// FR-N1 in-app notifications
export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState("");

  const timeZone = user.company?.timezone || "Asia/Riyadh";
  const when = (at) => new Date(at).toLocaleString("en-GB", { timeZone, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  useEffect(() => {
    api("/notifications")
      .then((data) => { setList(data.notifications); setUnread(data.unread); })
      .catch((err) => setError(err.message))
      .finally(() => setLoaded(true));
  }, []);

  const open = async (n) => {
    setError("");
    try {
      if (!n.read) {
        await api(`/notifications/${n.id}/read`, { method: "PATCH" });
        setList(list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        setUnread(unread - 1);
        changed();
      }
      if (n.link && allowed[user.role].includes(n.link)) navigate(n.link);
      else if (n.link) setDenied(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const markAll = async () => {
    setError("");
    try {
      await api("/notifications/read-all", { method: "POST" });
      setList(list.map((n) => ({ ...n, read: true })));
      setUnread(0);
      changed();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <PageTitle title="Notifications" />
      {error && <Banner type="danger">{error}</Banner>}
      {denied && <Banner type="warning">You no longer have access to this item. It may have been removed or your role has changed.</Banner>}
      <div className="card">
        <h2>In-app notifications / {unread} unread</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Time</th><th>Message</th><th>Destination</th></tr>
            </thead>
            <tbody>
              {list.map((n) => (
                <tr key={n.id} className="clickable" onClick={() => open(n)} style={{ fontWeight: n.read ? 400 : 700 }}>
                  <td>{when(n.createdAt)}</td>
                  <td>{!n.read && <span className="dot" aria-label="Unread" />}{n.message}</td>
                  <td>{destinations[n.link] || "–"}</td>
                </tr>
              ))}
              {loaded && list.length === 0 && <tr><td colSpan="3">No notifications.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="actions" style={{ marginBottom: 0 }}>
          <button className="btn" onClick={markAll} disabled={unread === 0}>Mark all read</button>
        </div>
      </div>
    </div>
  );
}

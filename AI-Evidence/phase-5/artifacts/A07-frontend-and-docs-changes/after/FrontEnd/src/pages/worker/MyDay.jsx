import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";

// Short text for the checklist result
export const readinessText = (ready) => (ready === true ? "Site ready" : ready === false ? "Site not ready" : "Checklist not submitted");

// FR-W1 today's tasks and current heat risk for the worker's site
export default function MyDay() {
  const navigate = useNavigate();
  const [day, setDay] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/my/day").then(setDay).catch((err) => setError(err.message));
  }, []);

  if (error) return <><PageTitle title="My Day" /><Banner type="danger">{error}</Banner></>;
  if (!day) return <><PageTitle title="My Day" /><p>Loading...</p></>;

  const { site, weather, restriction } = day;
  const restricted = restriction ? `Restricted ${restriction.from}-${restriction.to}` : "No restricted period today";

  return (
    <div>
      <PageTitle title="My Day" />
      {day.paused ? (
        <Banner type="danger">Outdoor work paused, follow your supervisor's instructions. {restricted}.</Banner>
      ) : (
        <Banner>
          {site ? site.name : "No site assigned"} / {weather ? <><Badge kind={weather.level} /> HI {weather.heatIndex} C</> : "No weather data"} / {readinessText(day.ready)} / {restricted}
        </Banner>
      )}

      {day.tasks.length === 0 ? (
        <div className="card">No tasks assigned for today.</div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Task</th><th>Site</th><th>Time</th><th>My status</th></tr>
            </thead>
            <tbody>
              {day.tasks.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => navigate(`/tasks/${t.id}`)}>
                  <td>{t.name}</td>
                  <td>{t.site.name}</td>
                  <td>{t.start}-{t.end}</td>
                  <td><Badge kind={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={() => navigate("/conditions")}>View Conditions</button>
        <button className="btn" onClick={() => navigate("/report-incident")}>Report Incident</button>
      </div>
      <p>Select an assignment to check in, take a break or finish your own work.</p>
    </div>
  );
}

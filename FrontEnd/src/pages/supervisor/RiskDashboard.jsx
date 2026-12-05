import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../AuthContext";
import PageTitle from "../../components/PageTitle";
import Banner from "../../components/Banner";
import Badge from "../../components/Badge";

// FR-SV2 weather-risk dashboard with site cards and hourly forecast
export default function RiskDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [chartSite, setChartSite] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/weather").then(setDashboard).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let active = true;
    if (chartSite) {
      api(`/weather/${chartSite.id}/forecast`).then((data) => {
        if (active) setForecast(data);
      }).catch((err) => { if (active) setError(err.message); });
    }
    return () => { active = false; };
  }, [chartSite, dashboard]);

  const refresh = async () => {
    setBusy(true);
    setError("");
    try {
      setDashboard(await api("/weather/refresh", { method: "POST" }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const updateTime = (time) => new Date(time).toLocaleTimeString("en-GB", {
    hour: "2-digit", minute: "2-digit", timeZone: user.company.timezone,
  });
  const days = [...new Set(forecast?.hourly.map(({ time }) => time.slice(0, 10)))];
  const restriction = dashboard?.restriction;

  return (
    <div>
      <PageTitle title="Risk dashboard" />
      {error && <Banner type="danger">{error}</Banner>}
      {restriction && <Banner type="warning">Outdoor restriction today: {restriction.from}–{restriction.to}.</Banner>}
      {dashboard?.sites.length === 0 && <p>No active worksites.</p>}

      <div className="card-grid">
        {dashboard?.sites.map(({ site, current, fetchedAt, ready, stale }) => (
          <div className="card" key={site.id}>
            <h2>{site.name}</h2>
            {current && <>
              <p>Temperature {current.temp} °C / Humidity {current.humidity}%</p>
              <p className="big">Heat index {current.heatIndex} °C / <Badge kind={current.level} /></p>
            </>}
            {stale ? (
              <Banner type="warning">{fetchedAt ? `Data from ${updateTime(fetchedAt)}, live updates unavailable.` : "Weather data unavailable."}</Banner>
            ) : fetchedAt && <p>Updated {updateTime(fetchedAt)}</p>}
            <p>{ready === null ? "Checklist not submitted" : <Badge kind={ready ? "Ready" : "Not ready"} />}</p>
            <div className="actions" style={{ marginBottom: 0 }}>
              <button className={`btn ${chartSite?.id === site.id ? "btn-primary" : ""}`} onClick={() => {
                setForecast(null);
                setChartSite(chartSite?.id === site.id ? null : site);
              }}>Hourly forecast</button>
              {ready !== true && <button className="btn" onClick={() => navigate(`/checklist?site=${site.id}`)}>Review readiness</button>}
            </div>
          </div>
        ))}
      </div>

      {chartSite && forecast && (
        <div className="card">
          <h2>Hourly forecast / {chartSite.name}</h2>
          {forecast.stale && forecast.fetchedAt && <Banner type="warning">
            Data from {updateTime(forecast.fetchedAt)}, live updates unavailable.
          </Banner>}
          {days.length === 0 && <p>No hourly forecast available.</p>}
          {days.map((date) => (
            <section key={date}>
              <h3>{date === forecast.date ? "Today" : "Tomorrow"} / {date}</h3>
              <div className="chart" style={{ overflowX: "auto" }}>
                {forecast.hourly.filter(({ time }) => time.startsWith(date)).map(({ time, heatIndex, level }) => {
                  const hour = time.slice(11);
                  const restricted = forecast.restrictedPeriods.some((p) =>
                    p.startDate <= date && date <= p.endDate && hour < p.dailyEnd && `${hour.slice(0, 2)}:59` >= p.dailyStart);
                  return (
                    <div key={time} className={`bar-col ${restricted ? "restricted" : ""}`} style={{ minWidth: 42 }} title={`${hour}: ${heatIndex} °C (${level})`}>
                      <span>{heatIndex}</span>
                      <div className={`bar ${level.toLowerCase()}`} style={{ height: `${Math.max(3, heatIndex * 2.5)}px` }} />
                      <span>{hour}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <p className="hint">Grey columns are the restricted period. Bar colors follow the risk level: <Badge kind="Low" /> <Badge kind="Caution" /> <Badge kind="High" /> <Badge kind="Extreme" /></p>
        </div>
      )}

      <div className="actions">
        <button className="btn" disabled={busy} onClick={refresh}>Refresh</button>
        <button className="btn" onClick={() => navigate("/planner")}>Open planner</button>
      </div>
    </div>
  );
}

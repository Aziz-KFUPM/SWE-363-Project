import { useEffect, useState } from "react";
import { api } from "../../api";
import { riskIcons } from "../../data/mock";
import PageTitle from "../../components/PageTitle";
import Badge from "../../components/Badge";
import Banner from "../../components/Banner";
import { readinessText } from "./MyDay";

// FR-W1 current conditions for the worker's site
export default function WorkConditions() {
  const [day, setDay] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/my/day").then(setDay).catch((err) => setError(err.message));
  }, []);

  if (error) return <><PageTitle title="Work conditions" /><Banner type="danger">{error}</Banner></>;
  if (!day) return <><PageTitle title="Work conditions" /><p>Loading...</p></>;

  const { site, weather, restriction, thresholds: t } = day;

  return (
    <div>
      <PageTitle title="Work conditions" />
      {restriction
        ? <Banner type="warning">Outdoor restriction today: {restriction.from}-{restriction.to}.</Banner>
        : <Banner>No restricted period today.</Banner>}
      <div className="card">
        <h2>{site ? `${site.name} / ${site.project}` : "No site assigned"}</h2>
        {weather ? (
          <>
            <p>Temperature {weather.temp} C / Humidity {weather.humidity}%</p>
            <p className="big">Heat index {weather.heatIndex} C / <Badge kind={weather.level} /></p>
            <p>{readinessText(day.ready)} / Updated {new Date(weather.fetchedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" })}</p>
          </>
        ) : <p>No weather data for this site yet.</p>}
      </div>
      <div className="card">
        <h3>Risk levels</h3>
        <div className="legend">
          {Object.keys(riskIcons).map((level) => <Badge key={level} kind={level} />)}
        </div>
        <p>Low below {t.caution} C, Caution {t.caution}-{t.high - 1} C, High {t.high}-{t.extreme - 1} C, Extreme {t.extreme} C and above.</p>
      </div>
    </div>
  );
}

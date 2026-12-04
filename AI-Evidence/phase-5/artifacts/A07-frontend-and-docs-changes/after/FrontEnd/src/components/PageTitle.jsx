const timeZone = "Asia/Riyadh";
const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone });

// Page heading with today's date in the company time zone
export default function PageTitle({ title }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="subtitle">{today} / {timeZone}</p>
    </>
  );
}

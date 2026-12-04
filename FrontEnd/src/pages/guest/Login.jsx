import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { homeByRole } from "../../data/mock";
import PageTitle from "../../components/PageTitle";
import Field from "../../components/Field";

// Seeded demo accounts (npm run seed in BackEnd)
const DEMO_PASSWORD = "HeatDemo1!";
const demoAccounts = ["worker@heatshield.test", "supervisor@heatshield.test", "safety@heatshield.test", "admin@heatshield.test", "new.worker@heatshield.test"];

// FR-G2 log in and redirect by role
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !password) return setError("Email and password are required");
    setBusy(true);
    try {
      const user = await login(email, password);
      navigate(user.mustChangePassword ? "/first-login" : homeByRole[user.role]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageTitle title="Log in" />
      <div className="row">
        <form className="card" onSubmit={submit} noValidate style={{ flex: 2 }}>
          <Field label="Email *">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password *" error={error}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div className="actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>Log in</button>
          </div>
          <p>Need an account? Ask your company administrator.</p>
        </form>
        <aside>
          <h2>Demo accounts</h2>
          {demoAccounts.map((a) => (
            <p key={a}><a href="#" onClick={(e) => { e.preventDefault(); setEmail(a); setPassword(DEMO_PASSWORD); }}>{a}</a></p>
          ))}
          <p>All use <b>{DEMO_PASSWORD}</b>. The last one shows the first-login password change.</p>
        </aside>
      </div>
    </div>
  );
}

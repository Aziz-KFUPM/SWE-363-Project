import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../AuthContext";
import { api, fieldErrors } from "../../api";
import { homeByRole } from "../../data/mock";
import { isStrongPassword, PASSWORD_HINT } from "../../validate";
import PageTitle from "../../components/PageTitle";
import Field from "../../components/Field";
import Banner from "../../components/Banner";

// FR-G2 change the temporary password on first login
export default function FirstLogin() {
  const { user, setUser, loading } = useAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.current) err.current = "Enter your temporary password";
    if (!isStrongPassword(form.next)) err.next = PASSWORD_HINT;
    if (form.confirm !== form.next) err.confirm = "Passwords do not match";
    setErrors(err);
    if (Object.keys(err).length) return;
    try {
      await api("/auth/change-password", { method: "POST", body: { currentPassword: form.current, newPassword: form.next, confirmPassword: form.confirm } });
      setDone(true);
      setTimeout(() => { setUser({ ...user, mustChangePassword: false }); navigate(homeByRole[user.role]); }, 1200);
    } catch (err) {
      setErrors(fieldErrors(err, { currentPassword: "current", newPassword: "next", confirmPassword: "confirm" }));
    }
  };

  if (loading) return null;
  if (!user) {
    return (
      <div className="card">
        <PageTitle title="Change temporary password" />
        <Banner type="warning">Log in with the temporary password from your administrator first.</Banner>
        <Link className="btn btn-primary" to="/login">Go to log in</Link>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <PageTitle title="Change temporary password" />
      <Banner type="warning">Your administrator gave you a temporary password. Choose a new one before continuing.</Banner>
      {done && <Banner type="success">Password updated. Opening your home page...</Banner>}
      <Field label="Temporary password *" error={errors.current}>
        <input name="current" type="password" value={form.current} onChange={set} />
      </Field>
      <Field label="New password *" error={errors.next} hint={PASSWORD_HINT}>
        <input name="next" type="password" value={form.next} onChange={set} />
      </Field>
      <Field label="Confirm new password *" error={errors.confirm}>
        <input name="confirm" type="password" value={form.confirm} onChange={set} />
      </Field>
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={done}>Save password</button>
      </div>
    </form>
  );
}

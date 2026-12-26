// My Account page: shows your details and lets you change your password
import { useState } from "react";
import { api } from "./api.js";
import { InfoGrid, PageHeader, PanelHead } from "./ui.jsx";
import PasswordInput from "./PasswordInput.jsx";

export default function MyAccount({ user }) {
  const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setMessage(null);
    if (form.newPassword !== form.confirmPassword) {
      setMessage({ ok: false, text: "New passwords do not match" });
      return;
    }
    setBusy(true);
    try {
      await api.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setMessage({ ok: true, text: "Password changed" });
      setForm(empty);
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="My Account" text="Your account details and password." />
      <div className="account-grid">
        <section className="panel">
          <PanelHead title="Account details" />
          <InfoGrid items={[
            ["Name", user.name],
            ["Email", user.email],
            ["Role", user.role],
            ["Joined", new Date(user.createdAt).toLocaleDateString()],
          ]} />
        </section>

        <section className="panel">
          <PanelHead title="Change password" />
          <form onSubmit={submit} className="account-form">
            <PasswordInput label="Current password" name="currentPassword" value={form.currentPassword} onChange={change} />
            <PasswordInput label="New password" name="newPassword" value={form.newPassword} onChange={change} />
            <PasswordInput label="Confirm new password" name="confirmPassword" value={form.confirmPassword} onChange={change} />
            {message && <p className={`save-msg ${message.ok ? "ok" : "bad"}`}>{message.text}</p>}
            <button className="primary-btn" disabled={busy}>{busy ? "Saving..." : "Change password"}</button>
          </form>
        </section>
      </div>
    </>
  );
}

import { useState } from "react";
import { Wind } from "lucide-react";
import { api } from "./api.js";
import PasswordInput from "./PasswordInput.jsx";
import "./pages.css";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (e) => {
    setForm((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result =
        mode === "login"
          ? await api.login(form)
          : await api.signup(form);

      localStorage.setItem("token", result.token);
      onLogin(result.user);
    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Server is not running"
          : err.message
      );
    } finally {
      setBusy(false);
    }
  }

  const switchMode = () => {
    setMode((current) =>
      current === "login" ? "signup" : "login"
    );
    setError("");
  };

  return (
    <main className="auth-page">
      <form
        className="panel auth-card"
        onSubmit={submit}
      >
        <div className="brand auth-brand">
          <div className="brand-icon">
            <Wind size={23} />
          </div>

          <div>
            <strong>
              ATMOS<span>AI</span>
            </strong>

            <small>
              {mode === "login"
                ? "Log in to your account"
                : "Create a new account"}
            </small>
          </div>
        </div>

        {mode === "signup" && (
          <label className="field">
            <span>Name</span>

            <input
              name="name"
              type="text"
              value={form.name}
              onChange={change}
              placeholder="Enter your name"
              autoComplete="name"
              required
            />
          </label>
        )}

        <label className="field">
          <span>Email</span>

          <input
            name="email"
            type="email"
            value={form.email}
            onChange={change}
            placeholder="Enter your email"
            autoComplete="email"
            required
          />
        </label>

        <PasswordInput
          label="Password"
          name="password"
          value={form.password}
          onChange={change}
        />

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="primary-btn auth-submit"
          disabled={busy}
        >
          {busy
            ? "Please wait..."
            : mode === "login"
              ? "Log in"
              : "Sign up"}
        </button>

        <p className="auth-switch">
          {mode === "login"
            ? "No account yet? "
            : "Already have an account? "}

          <button
            type="button"
            className="link-btn"
            onClick={switchMode}
          >
            {mode === "login" ? "Sign up" : "Log in"}
          </button>
        </p>
      </form>
    </main>
  );
}

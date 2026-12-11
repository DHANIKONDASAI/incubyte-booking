import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { storeAuth } from "../lib/auth";
import PageHeader from "../components/PageHeader";

interface RegisterResponse {
  id: number;
  email: string;
  role: string;
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [apiError, setApiError] = useState("");
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    let ok = true;
    setNameErr(""); setEmailErr(""); setPasswordErr("");

    if (!name.trim()) { setNameErr(S.auth.nameRequired); ok = false; }
    if (!email) { setEmailErr(S.auth.emailRequired); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailErr(S.auth.emailInvalid); ok = false;
    }
    if (!password) { setPasswordErr(S.auth.passwordRequired); ok = false; }
    else if (password.length < 6) { setPasswordErr(S.auth.passwordMin); ok = false; }

    return ok;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setBusy(true);
    try {
      const user = await apiFetch<RegisterResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });

      // Auto-login after registration
      const { token } = await apiFetch<{ token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      storeAuth(token, { id: user.id, email: user.email, role: user.role });
      navigate("/events");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setApiError(S.auth.registerConflict);
      } else {
        setApiError(S.errors.generic);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={S.auth.registerTitle} subtitle={S.auth.registerSubtitle} />
      <main className="page-container">
      <div className="max-w-sm">
        {apiError && <p className="msg-error mb-4">{apiError}</p>}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="field">
            <label htmlFor="name" className="field-label">
              {S.auth.nameLabel}
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {nameErr && <span className="field-error">{nameErr}</span>}
          </div>

          <div className="field">
            <label htmlFor="email" className="field-label">
              {S.auth.emailLabel}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {emailErr && <span className="field-error">{emailErr}</span>}
          </div>

          <div className="field">
            <label htmlFor="password" className="field-label">
              {S.auth.passwordLabel}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {passwordErr && <span className="field-error">{passwordErr}</span>}
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? S.auth.registering : S.auth.registerButton}
          </button>
        </form>

        <p className="mt-4 text-[13px] text-neutral-500">
          <Link to="/login" className="text-accent hover:underline">
            {S.auth.loginLink}
          </Link>
        </p>
      </div>
      </main>
    </>
  );
}

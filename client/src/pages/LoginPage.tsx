import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { storeAuth } from "../lib/auth";
import PageHeader from "../components/PageHeader";

interface LoginResponse {
  token: string;
}

interface MeResponse {
  id: number;
  email: string;
  role: string;
}

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [apiError, setApiError] = useState("");
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    let ok = true;
    setEmailErr("");
    setPasswordErr("");

    if (!email) { setEmailErr(S.auth.emailRequired); ok = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailErr(S.auth.emailInvalid); ok = false;
    }
    if (!password) { setPasswordErr(S.auth.passwordRequired); ok = false; }

    return ok;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setBusy(true);
    try {
      const { token } = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      // Decode user from token payload (base64 middle segment)
      const payload = JSON.parse(atob(token.split(".")[1]));
      const me = await apiFetch<MeResponse>("/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => ({ id: payload.sub, email, role: payload.role }));

      storeAuth(token, { id: me.id, email: me.email, role: me.role });
      navigate("/events");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 409)) {
        setApiError(S.auth.loginConflict);
      } else {
        setApiError(S.errors.generic);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title={S.auth.loginTitle} subtitle={S.auth.loginSubtitle} />
      <main className="page-container">
      <div className="max-w-sm">
        {apiError && <p className="msg-error mb-4">{apiError}</p>}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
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
              autoComplete="current-password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {passwordErr && <span className="field-error">{passwordErr}</span>}
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? S.auth.loggingIn : S.auth.loginButton}
          </button>
        </form>

        <p className="mt-4 text-[13px] text-neutral-500">
          <Link to="/register" className="text-accent hover:underline">
            {S.auth.registerLink}
          </Link>
        </p>
      </div>
      </main>
    </>
  );
}

import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { storeAuth } from "../lib/auth";
import CategoryIcon from "../components/CategoryIcon";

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
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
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
      if (err instanceof ApiError) {
        console.error(`Login failed: HTTP ${err.status} — ${err.message}`);
        setApiError(err.message);
      } else {
        console.error("Login failed:", err);
        setApiError(S.errors.generic);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-blobs">
          <div className="auth-blob auth-blob-1" />
          <div className="auth-blob auth-blob-2" />
          <div className="auth-blob auth-blob-3" />
        </div>
        <div className="auth-artwork-icons">
          <CategoryIcon category="music" size={52} color="rgba(255,255,255,0.09)" strokeWidth={1} />
          <CategoryIcon category="film" size={44} color="rgba(255,255,255,0.07)" strokeWidth={1} />
          <CategoryIcon category="food" size={40} color="rgba(255,255,255,0.07)" strokeWidth={1} />
          <CategoryIcon category="comedy" size={36} color="rgba(255,255,255,0.06)" strokeWidth={1} />
          <CategoryIcon category="conference" size={48} color="rgba(255,255,255,0.08)" strokeWidth={1} />
        </div>
        <div className="auth-product-line">
          <h2>{S.auth.productLine}</h2>
          <p>{S.auth.productLineSupport}</p>
        </div>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <h2>{S.auth.loginTitle}</h2>
          <p className="subtitle">{S.auth.loginSubtitle}</p>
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
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => { setEmailTouched(true); validate(); }}
              />
              <span className="field-underline" />
              {emailTouched && emailErr && <span className="field-error">{emailErr}</span>}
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
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => { setPasswordTouched(true); validate(); }}
              />
              <span className="field-underline" />
              {passwordTouched && passwordErr && <span className="field-error">{passwordErr}</span>}
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? (
                <>
                  <span className="spinner" style={{ marginRight: 8 }} />
                  {S.auth.loggingIn}
                </>
              ) : S.auth.loginButton}
            </button>
          </form>

          <p className="mt-4 text-[13px] text-neutral-500 text-center">
            <Link to="/register" className="text-accent hover:underline">
              {S.auth.registerLink}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

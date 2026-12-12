import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { apiFetch, ApiError } from "../lib/api";
import { storeAuth } from "../lib/auth";
import CategoryIcon from "../components/CategoryIcon";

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
  const [nameTouched, setNameTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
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

      // Auto-login after registration. A failure here must not mask a
      // successful account creation.
      try {
        const { token } = await apiFetch<{ token: string }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        storeAuth(token, { id: user.id, email: user.email, role: user.role });
      } catch (loginErr) {
        setApiError(
          loginErr instanceof ApiError
            ? loginErr.message
            : S.errors.generic
        );
        return;
      }

      navigate("/events");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setApiError(S.auth.registerConflict);
      } else if (err instanceof ApiError) {
        // Surface the real server error message instead of a generic one.
        setApiError(err.message);
      } else {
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
          <h2>{S.auth.registerTitle}</h2>
          <p className="subtitle">{S.auth.registerSubtitle}</p>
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
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => { setNameTouched(true); validate(); }}
              />
              <span className="field-underline" />
              {nameTouched && nameErr && <span className="field-error">{nameErr}</span>}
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
                autoComplete="new-password"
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
                  {S.auth.registering}
                </>
              ) : S.auth.registerButton}
            </button>
          </form>

          <p className="mt-4 text-[13px] text-neutral-500 text-center">
            <Link to="/login" className="text-accent hover:underline">
              {S.auth.loginLink}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

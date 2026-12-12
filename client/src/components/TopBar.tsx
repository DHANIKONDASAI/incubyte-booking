import { NavLink, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { useAuth, clearAuth } from "../lib/auth";
import { useState, useEffect, useRef } from "react";

export default function TopBar() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const initial = (user?.email ?? "u@example.com").charAt(0).toUpperCase();
  const name = (user?.email ?? "").split("@")[0] || "User";

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownOpen && dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDropdownOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [dropdownOpen]);

  function handleLogout() {
    clearAuth();
    navigate("/login");
    setMobileOpen(false);
    setDropdownOpen(false);
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "nav-link-active" : "nav-link";

  const appLinks = (
    <>
      <NavLink to="/events" className={linkClass} onClick={() => setMobileOpen(false)}>
        {S.nav.events}
      </NavLink>
      {user && (
        <NavLink to="/my-bookings" className={linkClass} onClick={() => setMobileOpen(false)}>
          {S.nav.myBookings}
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin/events" className={linkClass} onClick={() => setMobileOpen(false)}>
          {S.nav.admin}
        </NavLink>
      )}
      {!user && (
        <>
          <NavLink to="/login" className={linkClass} onClick={() => setMobileOpen(false)}>
            {S.nav.login}
          </NavLink>
          <NavLink to="/register" className={linkClass} onClick={() => setMobileOpen(false)}>
            {S.nav.register}
          </NavLink>
        </>
      )}
    </>
  );

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <NavLink to="/" className="topbar-brand" onClick={() => setMobileOpen(false)}>
          <span className="logo-mark" />
          {S.appName}
        </NavLink>

        <nav>
          <div className="desktop-links">{appLinks}</div>
          {user && (
            <div className="user-wrap">
              <button
                className="avatar-btn"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
              >
                <span className="avatar-initial">{initial}</span>
                <span className="chevron">▾</span>
              </button>
              <div ref={dropdownRef} className={`user-dropdown${dropdownOpen ? " open" : ""}`}>
                <div className="dropdown-head">
                  <div className="dropdown-name">{name}</div>
                  <div className="dropdown-email">{user?.email}</div>
                </div>
                <button className="dropdown-item" onClick={() => { setDropdownOpen(false); navigate("/my-bookings"); }}>
                  {S.nav.myBookings}
                </button>
                <button className="dropdown-item dropdown-logout" onClick={handleLogout}>
                  {S.nav.logout}
                </button>
              </div>
            </div>
          )}
          <button
            className="menu-toggle"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
          {mobileOpen && (
            <div className="mobile-menu" onClick={() => setMobileOpen(false)}>
              <div className="mobile-menu-inner" onClick={(e) => e.stopPropagation()}>
                {appLinks}
                {user && <div className="mobile-divider" />}
                {user ? (
                  <button onClick={handleLogout} className="mobile-signout">
                    {S.nav.logout}
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

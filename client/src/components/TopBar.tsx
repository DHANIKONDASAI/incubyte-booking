import { NavLink, useNavigate } from "react-router-dom";
import { S } from "../strings";
import { useAuth, clearAuth } from "../lib/auth";

export default function TopBar() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    clearAuth();
    navigate("/login");
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? "nav-link-active" : "nav-link";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <NavLink to="/" className="topbar-brand">
          {S.appName}
        </NavLink>

        <nav style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <NavLink to="/events" className={linkClass}>
            {S.nav.events}
          </NavLink>

          {user && (
            <NavLink to="/my-bookings" className={linkClass}>
              {S.nav.myBookings}
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin/events" className={linkClass}>
              {S.nav.admin}
            </NavLink>
          )}

          {user ? (
            <button onClick={handleLogout} className="nav-link">
              {S.nav.logout}
            </button>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                {S.nav.login}
              </NavLink>
              <NavLink to="/register" className={linkClass}>
                {S.nav.register}
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

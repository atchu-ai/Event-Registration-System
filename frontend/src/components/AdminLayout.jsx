import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const items = [
  { label: "Dashboard", path: "/admin/dashboard", icon: "▦" },
  { label: "Events", path: "/admin/events", icon: "▣" },
  { label: "Registrations", path: "/admin/registrations", icon: "▤" },
  { label: "Participants", path: "/admin/participants", icon: "♙" },
  { label: "Reports", path: "/admin/reports", icon: "▥" },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = () => { logout(); navigate("/admin/login"); };
  const initial = (user?.name || user?.email || "A").charAt(0).toUpperCase();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><span className="admin-brand-mark">E</span><span>evently<span className="admin-brand-dot">.</span></span></div>
        <div className="admin-workspace-label">WORKSPACE</div>
        <nav className="admin-nav">
          {items.map((item) => <NavLink key={item.path} to={item.path} className={({ isActive }) => `admin-nav-link${isActive ? " active" : ""}`}>
            <span className="admin-nav-icon">{item.icon}</span><span>{item.label}</span>
          </NavLink>)}
        </nav>
        <div className="admin-sidebar-bottom"><div className="admin-help-mark">?</div><div><strong>Need help?</strong><small>Manage your event workspace</small></div></div>
      </aside>
      <div className="admin-main-area">
        <header className="admin-topbar">
          <div><span className="admin-topbar-kicker">EVENT MANAGEMENT</span><strong>Admin workspace</strong></div>
          <div className="admin-user-area"><div className="admin-avatar">{initial}</div><div className="admin-user-copy"><strong>{user?.name || "Administrator"}</strong><small>Administrator</small></div><button className="admin-logout" onClick={signOut}>Log out</button></div>
        </header>
        <main className="admin-page-content"><Outlet /></main>
        <footer className="admin-footer">© {new Date().getFullYear()} Evently · Admin workspace</footer>
      </div>
    </div>
  );
}

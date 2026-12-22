import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate("/login"); };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <span className="brand-mark">E</span> Evently
        </Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav" aria-controls="nav" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="nav">
          <ul className="navbar-nav me-auto ms-lg-4">
            <li className="nav-item"><NavLink className="nav-link" to="/" end>Discover</NavLink></li>
            {user?.role === "participant" && <li className="nav-item"><NavLink className="nav-link" to="/my-registrations">My registrations</NavLink></li>}
            {user?.role === "admin" && <>
              <li className="nav-item"><NavLink className="nav-link" to="/admin/dashboard">Dashboard</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/admin/events">Events</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/admin/registrations">Registrations</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/admin/participants">Participants</NavLink></li>
              <li className="nav-item"><NavLink className="nav-link" to="/admin/reports">Reports</NavLink></li>
            </>}
          </ul>
          <div className="d-flex align-items-center gap-2">
            {user ? <>
              <span className="text-white small d-none d-lg-inline">{user.name} · {user.role}</span>
              <button className="btn btn-light btn-sm" onClick={doLogout}>Sign out</button>
            </> : <>
              <Link className="btn btn-outline-light btn-sm" to="/login">Log in</Link>
              <Link className="btn btn-light btn-sm" to="/register">Create account</Link>
            </>}
          </div>
        </div>
      </div>
    </nav>
  );
}

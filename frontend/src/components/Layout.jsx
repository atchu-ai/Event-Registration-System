import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";

export default function Layout() {
  return (
    <div className="app-shell d-flex flex-column">
      <Navbar />
      <main className="container main-container flex-grow-1">
        <Outlet />
      </main>
      <footer className="footer">© {new Date().getFullYear()} Evently · Discover experiences. Create memories.</footer>
    </div>
  );
}

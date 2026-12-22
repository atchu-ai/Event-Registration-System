import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errMsg } from "../services/utils";

export default function Login() {
  const { login } = useAuth(); const navigate = useNavigate(); const isAdminLogin = useLocation().pathname === "/admin/login";
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = async (e) => { e.preventDefault(); setError(""); setLoading(true); try { const user = await login(form.email, form.password); if (isAdminLogin && user.role !== "admin") { setError("This account does not have administrator access."); return; } navigate(user.role === "admin" ? "/admin/dashboard" : "/"); } catch (err) { setError(errMsg(err)); } finally { setLoading(false); } };
  return <div className="auth-wrap"><aside className="auth-aside"><div><div className="auth-symbol">✳</div><div className="eyebrow" style={{color:'#c4bcff'}}>Welcome back</div><h2>Your next chapter starts here.</h2><p>Sign in to manage your registrations, explore new experiences and stay connected with the events that matter.</p></div><small style={{color:'#c7cbea'}}>EVENTLY · DISCOVER MORE</small></aside><section className="auth-form"><h3>{isAdminLogin ? "Admin sign in" : "Sign in to Evently"}</h3><p className="muted">{isAdminLogin ? "Sign in to manage your event workspace." : "Enter your account details to continue."}</p>{error && <div className="alert alert-danger">{error}</div>}<form onSubmit={handleSubmit}><div className="mb-3"><label className="form-label">Email address</label><input className="form-control" type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required /></div><div className="mb-4"><label className="form-label">Password</label><input className="form-control" type="password" name="password" placeholder="Enter your password" value={form.password} onChange={handleChange} required /></div><button className="btn btn-primary w-100" disabled={loading}>{loading ? "Signing in…" : "Sign in →"}</button></form>{!isAdminLogin && <p className="mt-4 mb-0 text-muted">New to Evently? <Link to="/register">Create an account</Link></p>}</section></div>;
}

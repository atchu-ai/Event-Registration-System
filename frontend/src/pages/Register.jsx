import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import { errMsg, fieldErrors } from "../services/utils";

const fields = [["name", "Full name", "text"], ["email", "Email address", "email"], ["phone", "Phone number", "text"], ["organisation", "Organisation", "text"], ["password", "Password (min 6 characters)", "password"]];
export default function Register() {
  const navigate = useNavigate(); const [form, setForm] = useState({ name: "", email: "", phone: "", organisation: "", password: "" });
  const [errors, setErrors] = useState({}); const [message, setMessage] = useState(""); const [loading, setLoading] = useState(false);
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleSubmit = async (e) => { e.preventDefault(); setErrors({}); setMessage(""); setLoading(true); try { await api.post("/auth/register", form); navigate("/login"); } catch (err) { setMessage(errMsg(err)); setErrors(fieldErrors(err)); } finally { setLoading(false); } };
  return <div className="auth-wrap"><aside className="auth-aside"><div><div className="auth-symbol">✧</div><div className="eyebrow" style={{color:'#c4bcff'}}>Join the community</div><h2>Make room for new possibilities.</h2><p>Create your account and get access to workshops, conferences and experiences designed to move you forward.</p></div><small style={{color:'#c7cbea'}}>YOUR EXPERIENCE STARTS HERE</small></aside><section className="auth-form"><h3>Create your account</h3><p className="muted">A few details and you’re ready to explore.</p>{message && <div className="alert alert-danger">{message}</div>}<form onSubmit={handleSubmit} className="row g-3">{fields.map(([name, label, type]) => <div className="col-12" key={name}><label className="form-label">{label}</label><input className={`form-control ${errors[name] ? "is-invalid" : ""}`} type={type} name={name} placeholder={label} value={form[name]} onChange={handleChange} required />{errors[name] && <div className="invalid-feedback">{errors[name]}</div>}</div>)}<div className="col-12"><button className="btn btn-primary w-100" disabled={loading}>{loading ? "Creating account…" : "Create account →"}</button></div></form><p className="mt-4 mb-0 text-muted">Already a member? <Link to="/login">Sign in</Link></p></section></div>;
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Alert from "../components/Alert";
import { errMsg, fmtDate, badge } from "../services/utils";

export default function MyRegistrations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/registrations/mine");
      setRows(res.data.data.registrations);
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this registration?")) return;
    try {
      await api.patch(`/registrations/${id}/cancel`);
      setMsg({ type: "success", text: "Registration cancelled" });
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    }
    load();
  };

  return (
    <>
      <h3 className="mb-3">My Registrations</h3>
      <Alert msg={msg} onClose={() => setMsg(null)} />
      {loading ? <p>Loading...</p> : rows.length === 0 ? (
        <div className="alert alert-info">You have not registered for any event. <Link to="/">Browse events</Link></div>
      ) : (
        <div className="table-responsive bg-white rounded shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr><th>Event</th><th>Date</th><th>Venue</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/events/${r.event?.id}`}>{r.event?.title}</Link></td>
                  <td>{fmtDate(r.event?.date)} {r.event?.start_time}</td>
                  <td>{r.event?.venue}</td>
                  <td><span className={`badge bg-${badge(r.status)}`}>{r.status}</span></td>
                  <td className="text-end">
                    {r.status !== "Cancelled" && (
                      <button className="btn btn-outline-danger btn-sm" onClick={() => cancel(r.id)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

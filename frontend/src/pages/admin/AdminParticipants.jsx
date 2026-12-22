import { useEffect, useState } from "react";
import api from "../../services/api";
import Alert from "../../components/Alert";
import { errMsg } from "../../services/utils";

export default function AdminParticipants() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [studentEvents, setStudentEvents] = useState([]);
  const [eventLoading, setEventLoading] = useState(false);

  const load = async () => {
    setLoading(true);

    try {
      const res = await api.get("/participants", {
        params: search ? { search } : {}
      });

      setRows(res.data.data.participants);
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Activate / Deactivate student account
  const toggle = async (p) => {
    try {
      await api.patch(`/participants/${p.id}`, {
        is_active: !p.is_active
      });

      setMsg({
        type: "success",
        text: `Participant ${p.is_active ? "deactivated" : "activated"}`
      });

      load();
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    }
  };

  // Load individual student's registrations
  const manageEvents = async (p) => {
    setSelected(p);
    setEventLoading(true);
    setStudentEvents([]);

    try {
      const res = await api.get("/registrations", {
        params: { search: p.email }
      });

      const registrations =
        res.data.data.registrations || [];

      const filtered = registrations.filter(
        (r) =>
          r.user.email === p.email &&
          r.status !== "Cancelled"
      );

      setStudentEvents(filtered);
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    } finally {
      setEventLoading(false);
    }
  };

  // Cancel only selected event registration
  const cancelEvent = async (registration) => {
    const confirmCancel = window.confirm(
      `Cancel registration for ${registration.event.title}?`
    );

    if (!confirmCancel) return;

    try {
      await api.patch(
        `/registrations/${registration.id}/cancel`
      );

      setMsg({
        type: "success",
        text: `${registration.event.title} registration cancelled`
      });

      await manageEvents(selected);
      await load();
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    }
  };

  return (
    <>
      <h3 className="mb-3">Participants</h3>

      <Alert
        msg={msg}
        onClose={() => setMsg(null)}
      />

      <form
        className="row g-2 mb-3"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <div className="col-md-6">
          <input
            className="form-control"
            placeholder="Search name, email, organisation"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="col-md-2">
          <button className="btn btn-outline-primary w-100">
            Search
          </button>
        </div>
      </form>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-responsive bg-white rounded shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Organisation</th>
                <th>Active Events</th>
                <th>Status</th>
                <th>Manage</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-muted">
                    No participants
                  </td>
                </tr>
              )}

              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>

                  <td>
                    {p.email}
                    <div className="small text-muted">
                      {p.phone}
                    </div>
                  </td>

                  <td>{p.organisation}</td>

                  <td>{p.active_registrations}</td>

                  <td>
                    <span
                      className={`badge bg-${
                        p.is_active ? "success" : "secondary"
                      }`}
                    >
                      {p.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="text-nowrap">
                    <button
                      className="btn btn-outline-primary btn-sm me-1"
                      onClick={() => manageEvents(p)}
                    >
                      Manage Events
                    </button>

                    <button
                      className={`btn btn-sm ${
                        p.is_active
                          ? "btn-outline-danger"
                          : "btn-outline-success"
                      }`}
                      onClick={() => toggle(p)}
                    >
                      {p.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Student Event Management */}
      {selected && (
        <div className="card shadow-sm mt-4">
          <div className="card-body">

            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 className="mb-1">
                  Manage Student Events
                </h5>
                <div className="small text-muted">
                  {selected.name} · {selected.email}
                </div>
              </div>

              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() => {
                  setSelected(null);
                  setStudentEvents([]);
                }}
              >
                Close
              </button>
            </div>

            {eventLoading ? (
              <p>Loading student events...</p>
            ) : studentEvents.length === 0 ? (
              <p className="text-muted">
                No active event registrations.
              </p>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Event Name</th>
                      <th>Event Date</th>
                      <th>Registration Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {studentEvents.map((r) => (
                      <tr key={r.id}>
                        <td>{r.event.title}</td>

                        <td>{r.event.date}</td>

                        <td>
                          <span className="badge bg-success">
                            {r.status}
                          </span>
                        </td>

                        <td>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => cancelEvent(r)}
                          >
                            Cancel Event
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </div>
      )}
    </>
  );
}
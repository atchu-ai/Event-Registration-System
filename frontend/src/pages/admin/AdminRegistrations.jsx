import { useEffect, useState } from "react";
import api from "../../services/api";
import Alert from "../../components/Alert";
import { errMsg, fmtDate, fmtDateTime, badge } from "../../services/utils";

export default function AdminRegistrations() {
  const [rows, setRows] = useState([]);
  const [events, setEvents] = useState([]);

  const [f, setF] = useState({
    event_id: "",
    status: "",
    search: ""
  });

  const [allocation, setAllocation] = useState({
    event_id: "",
    student_email: ""
  });

  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allocating, setAllocating] = useState(false);

  // Load registrations
  const load = async (filters = f) => {
    setLoading(true);

    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v)
      );

      const res = await api.get("/registrations", { params });

      setRows(res.data.data.registrations);
    } catch (err) {
      setMsg({
        type: "danger",
        text: errMsg(err)
      });
    } finally {
      setLoading(false);
    }
  };

  // Load events
  useEffect(() => {
    load();

    api.get("/events")
      .then((res) => {
        setEvents(res.data.data.events || []);
      })
      .catch(() => {});
  }, []);

  // Approve and cancel
  const act = async (id, action) => {
    try {
      const res = await api.patch(
        `/registrations/${id}/${action}`
      );

      setMsg({
        type: "success",
        text: res.data.message
      });

      load();
    } catch (err) {
      setMsg({
        type: "danger",
        text: errMsg(err)
      });
    }
  };

  // Filter changes
  const change = (e) => {
    setF({
      ...f,
      [e.target.name]: e.target.value
    });
  };

  // Allocation form changes
  const allocationChange = (e) => {
    setAllocation({
      ...allocation,
      [e.target.name]: e.target.value
    });
  };

  // Direct seat allocation
  const allocateSeat = async (e) => {
    e.preventDefault();

    if (!allocation.event_id || !allocation.student_email.trim()) {
      setMsg({
        type: "danger",
        text: "Please select an event and enter student email"
      });
      return;
    }

    setAllocating(true);

    try {
      const res = await api.post(
        "/registrations/allocate",
        {
          event_id: allocation.event_id,
          student_email: allocation.student_email.trim()
        }
      );

      setMsg({
        type: "success",
        text: res.data.message || "Seat allocated successfully"
      });

      setAllocation({
        event_id: "",
        student_email: ""
      });

      await load();
    } catch (err) {
      setMsg({
        type: "danger",
        text: errMsg(err)
      });
    } finally {
      setAllocating(false);
    }
  };

  // Individual events only
  const individualEvents = events.filter(
    (event) =>
      (event.participation_type || "Individual") === "Individual"
  );

  return (
    <>
      <h3 className="mb-3">Registrations</h3>

      <Alert
        msg={msg}
        onClose={() => setMsg(null)}
      />

      {/* Direct Seat Allocation */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">

          <h5 className="mb-3">
            Admin Direct Seat Allocation
          </h5>

          <p className="text-muted small">
            Admin can directly allocate an available event seat
            to a registered student.
          </p>

          <form
            className="row g-3"
            onSubmit={allocateSeat}
          >

            <div className="col-md-5">
              <label className="form-label">
                Select Event
              </label>

              <select
                className="form-select"
                name="event_id"
                value={allocation.event_id}
                onChange={allocationChange}
                required
              >
                <option value="">Choose an event</option>

                {individualEvents.map((event) => (
                  <option
                    key={event.id}
                    value={event.id}
                  >
                    {event.title} ({event.date})
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-5">
              <label className="form-label">
                Student Email
              </label>

              <input
                type="email"
                className="form-control"
                name="student_email"
                placeholder="Enter student email"
                value={allocation.student_email}
                onChange={allocationChange}
                required
              />
            </div>

            <div className="col-md-2 d-flex align-items-end">
              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={allocating}
              >
                {allocating ? "Allocating..." : "Allocate Seat"}
              </button>
            </div>

          </form>
        </div>
      </div>

      {/* Registration Filters */}
      <h5 className="mb-3">All Registrations</h5>

      <form
        className="row g-2 mb-3"
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >

        <div className="col-md-4">
          <select
            className="form-select"
            name="event_id"
            value={f.event_id}
            onChange={change}
          >
            <option value="">All events</option>

            {events.map((event) => (
              <option
                key={event.id}
                value={event.id}
              >
                {event.title} ({event.date})
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-3">
          <select
            className="form-select"
            name="status"
            value={f.status}
            onChange={change}
          >
            <option value="">All statuses</option>
            <option>Registered</option>
            <option>Approved</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="col-md-3">
          <input
            className="form-control"
            name="search"
            placeholder="Name, email or event"
            value={f.search}
            onChange={change}
          />
        </div>

        <div className="col-md-2">
          <button className="btn btn-outline-primary w-100">
            Filter
          </button>
        </div>

      </form>

      {/* Registration Table */}
      {loading ? (
        <p>Loading...</p>
      ) : (

        <div className="table-responsive bg-white rounded shadow-sm">

          <table className="table align-middle mb-0">

            <thead className="table-light">
              <tr>
                <th>Participant</th>
                <th>Event</th>
                <th>Registered on</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>

            <tbody>

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan="5"
                    className="text-center text-muted"
                  >
                    No registrations
                  </td>
                </tr>
              )}

              {rows.map((r) => (

                <tr key={r.id}>

                  <td>
                    {r.user.name}

                    <div className="small text-muted">
                      {r.user.email} · {r.user.organisation}
                    </div>
                  </td>

                  <td>
                    {r.event.title}

                    <div className="small text-muted">
                      {fmtDate(r.event.date)}
                    </div>
                  </td>

                  <td>
                    {fmtDateTime(r.registered_at)}
                  </td>

                  <td>
                    <span
                      className={`badge bg-${badge(r.status)}`}
                    >
                      {r.status}
                    </span>
                  </td>

                  <td className="text-end text-nowrap">

                    {r.status === "Registered" && (
                      <button
                        className="btn btn-success btn-sm me-1"
                        onClick={() => act(r.id, "approve")}
                      >
                        Approve
                      </button>
                    )}

                    {r.status !== "Cancelled" && (
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => act(r.id, "cancel")}
                      >
                        Cancel
                      </button>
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
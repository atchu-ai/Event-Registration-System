import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import Alert from "../../components/Alert";
import { errMsg, fmtDate, badge } from "../../services/utils";

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);

    try {
      const params = {};

      if (search) params.search = search;
      if (status) params.status = status;

      const res = await api.get("/events", { params });
      setEvents(res.data.data.events);
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cancelEvent = async (e) => {
    if (
      !window.confirm(
        `Cancel "${e.title}"? All its registrations will be cancelled.`
      )
    ) return;

    try {
      await api.delete(`/events/${e.id}`);
      setMsg({ type: "success", text: "Event cancelled successfully!" });
    } catch (err) {
      setMsg({ type: "danger", text: errMsg(err) });
    }

    load();
  };

  return (
    <div className="events-page">

      {/* PAGE HEADER */}
      <div className="events-page-header">
        <div>
          <div className="eyebrow">EVENT MANAGEMENT</div>
          <h1 className="page-title">Manage Events</h1>
          <p className="page-subtitle">
            Create, update and manage all your events in one place.
          </p>
        </div>

        <Link
          className="btn btn-primary add-event-btn"
          to="/admin/events/form"
        >
          <span>＋</span> Add New Event
        </Link>
      </div>

      <Alert msg={msg} onClose={() => setMsg(null)} />

      {/* SUMMARY */}
      <div className="events-summary">
        <div className="events-summary-icon">✦</div>
        <div>
          <span>Total Events</span>
          <h3>{events.length}</h3>
        </div>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="events-filter-card">
        <div className="filter-title">
          <div>
            <h5>Search & Filter</h5>
            <p>Find events using title or status.</p>
          </div>
          <span className="filter-symbol">⌕</span>
        </div>

        <form
          className="row g-3 align-items-end"
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
        >
          <div className="col-md-5">
            <label className="form-label">Search Event</label>
            <input
              className="form-control"
              placeholder="Enter event title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">Event Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="col-md-3 d-flex gap-2">
            <button className="btn btn-primary flex-grow-1">
              Search
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => {
                setSearch("");
                setStatus("");
                setTimeout(() => {
                  setSearch("");
                  setStatus("");
                  api.get("/events").then((res) => {
                    setEvents(res.data.data.events);
                  }).catch((err) => {
                    setMsg({ type: "danger", text: errMsg(err) });
                  });
                }, 0);
              }}
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {/* EVENTS TABLE */}
      <div className="events-table-card">

        <div className="events-table-heading">
          <div>
            <h5>All Events</h5>
            <p>Manage your event details and availability.</p>
          </div>

          <span className="event-count-badge">
            {events.length} Events
          </span>
        </div>

        {loading ? (
          <div className="events-loading">
            <div className="spinner-border text-primary"></div>
            <p>Loading events...</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table events-table align-middle mb-0">
              <thead>
                <tr>
                  <th>EVENT DETAILS</th>
                  <th>DATE & TIME</th>
                  <th>VENUE</th>
                  <th>SEATS</th>
                  <th>STATUS</th>
                  <th className="text-end">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {events.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="events-empty">
                        <div>📅</div>
                        <h5>No Events Found</h5>
                        <p>Try changing your search or filter.</p>
                      </div>
                    </td>
                  </tr>
                )}

                {events.map((e) => (
                  <tr key={e.id}>

                    <td>
                      <div className="event-title-cell">
                        <strong>{e.title}</strong>
                        <span>{e.category}</span>
                      </div>
                    </td>

                    <td>
                      <div className="event-date-cell">
                        <strong>{fmtDate(e.date)}</strong>
                        <span>{e.start_time} - {e.end_time}</span>
                      </div>
                    </td>

                    <td>
                      <span className="event-venue">
                        📍 {e.venue}
                      </span>
                    </td>

                    <td>
                      <div className="event-seat-cell">
                        <strong>{e.registered_count}/{e.capacity}</strong>
                        <span>Registered</span>
                      </div>
                    </td>

                    <td>
                      <span className={`badge bg-${badge(e.status)}`}>
                        {e.status}
                      </span>
                    </td>

                    <td className="text-end text-nowrap">
                      {e.status !== "cancelled" ? (
                        <div className="event-actions">
                          <Link
                            className="btn btn-outline-primary btn-sm"
                            to={`/admin/events/form/${e.id}`}
                          >
                            Edit
                          </Link>

                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => cancelEvent(e)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span className="cancelled-label">
                          Cancelled
                        </span>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
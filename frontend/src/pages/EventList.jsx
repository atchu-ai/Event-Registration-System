import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { errMsg, fmtDate } from "../services/utils";

const empty = { search: "", category: "", date: "" };
const accents = ["#e9e7ff", "#dceeff", "#ffe9df", "#e2f5ee"];

export default function EventList() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (f) => {
    setLoading(true);
    setError("");

    try {
      const params = Object.fromEntries(
        Object.entries(f).filter(([, v]) => v)
      );

      const res = await api.get("/events", { params });
      setEvents(res.data.data.events);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(empty);

    api.get("/events/categories")
      .then((r) => setCategories(r.data.data.categories))
      .catch(() => {});
  }, []);

  const change = (e) =>
    setFilters({ ...filters, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    load(filters);
  };

  const clear = () => {
    setFilters(empty);
    load(empty);
  };

  return (
    <>
      <section className="hero-panel">
        <div className="hero-content">
          <div className="hero-kicker">Ideas meet experiences</div>
          <h1>Find your next<br />great experience.</h1>
          <p>
            Discover inspiring workshops, conferences and community events.
            Your next opportunity to learn, connect and grow is waiting.
          </p>
          <a className="hero-cta" href="#explore">
            Explore events <span>↗</span>
          </a>
        </div>
      </section>

      <section id="explore">
        <div className="section-heading">
          <div>
            <div className="eyebrow">Curated for you</div>
            <h2>Explore upcoming events</h2>
            <p>Find something worth showing up for.</p>
          </div>
          <span className="text-muted small">
            {events.length} events found
          </span>
        </div>

        <form
          className="filter-panel row g-2 align-items-center"
          onSubmit={submit}
        >
          <div className="col-lg-4">
            <input
              className="form-control"
              name="search"
              placeholder="⌕ Search events by title..."
              value={filters.search}
              onChange={change}
            />
          </div>

          <div className="col-lg-3">
            <select
              className="form-select"
              name="category"
              value={filters.category}
              onChange={change}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="col-lg-3">
            <input
              className="form-control"
              type="date"
              name="date"
              value={filters.date}
              onChange={change}
            />
          </div>

          <div className="col-lg-2 d-flex gap-2">
            <button className="btn btn-primary flex-fill">
              Search
            </button>
            <button
              type="button"
              className="btn btn-light"
              onClick={clear}
            >
              Clear
            </button>
          </div>
        </form>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {loading ? (
          <div className="loading-text">
            Finding great events for you…
          </div>
        ) : events.length === 0 ? (
          <div className="empty-state">
            <div className="icon">✦</div>
            <h5>No events found</h5>
            <p>Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="row g-4">
            {events.map((e, i) => (
              <div className="col-md-6 col-lg-4" key={e.id}>
                <article className="card event-card h-100">
                  <div className="card-body d-flex flex-column">

                    <div
                      className="event-art"
                      style={{
                        background: `linear-gradient(135deg, ${accents[i % accents.length]}, #f8f9ff)`
                      }}
                    >
                      <small>{e.category || "Featured event"}</small>
                      <span>✳</span>
                    </div>

                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="badge bg-light text-dark">
                        {fmtDate(e.date)}
                      </span>

                      {e.is_full ? (
                        <span className="badge bg-danger">
                          Fully booked
                        </span>
                      ) : (
                        <span className="badge bg-success-subtle text-success">
                          {e.seats_left} seats left
                        </span>
                      )}
                    </div>

                    <h5>{e.title}</h5>

                    {/* Free / Paid Badge */}
                    <div className="mb-2">
                      {e.payment_type === "Paid" ? (
                        <span className="badge bg-warning text-dark">
                          PAID – ₹{e.registration_fee}
                        </span>
                      ) : (
                        <span className="badge bg-success">
                          FREE
                        </span>
                      )}
                    </div>

                    <p className="text-muted small mb-2">
                      ◷ {e.start_time} – {e.end_time}
                    </p>

                    <p className="text-muted small mb-4">
                      ⌖ {e.venue}
                    </p>

                    <Link
                      className="btn btn-outline-primary w-100 mt-auto"
                      to={`/events/${e.id}`}
                    >
                      Explore event <span className="ms-1">→</span>
                    </Link>

                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
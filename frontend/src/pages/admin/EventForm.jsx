import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";
import { errMsg, fieldErrors } from "../../services/utils";

const blank = {
  title: "",
  description: "",
  category: "",
  venue: "",
  date: "",
  start_time: "",
  end_time: "",
  registration_deadline: "",
  capacity: "",
  status: "open",

  payment_type: "Free",
  registration_fee: 0,

  participation_type: "Individual",
  min_team_size: 2,
  max_team_size: 4,
};

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;

    api.get(`/events/${id}`)
      .then((r) => {
        const event = r.data.data.event;

        setForm({
          ...blank,
          ...event,
          payment_type: event.payment_type || "Free",
          registration_fee: event.registration_fee ?? 0,
          participation_type: event.participation_type || "Individual",
          min_team_size: event.min_team_size ?? 2,
          max_team_size: event.max_team_size ?? 4,
        });
      })
      .catch((e) => setMessage(errMsg(e)));
  }, [id]);

  const change = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,

      ...(name === "payment_type" && value === "Free"
        ? { registration_fee: 0 }
        : {}),

      ...(name === "participation_type" && value === "Individual"
        ? { min_team_size: 1, max_team_size: 1 }
        : {}),

      ...(name === "participation_type" && value !== "Individual"
        ? {
            min_team_size: 2,
            max_team_size: 4,
          }
        : {}),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();

    setErrors({});
    setMessage("");

    if (
      form.payment_type === "Paid" &&
      (!form.registration_fee || Number(form.registration_fee) <= 0)
    ) {
      setMessage("Please enter a valid registration fee.");
      return;
    }

    if (form.participation_type !== "Individual") {
      const min = Number(form.min_team_size);
      const max = Number(form.max_team_size);

      if (min < 2 || max < 2 || min > max) {
        setMessage("Please enter valid minimum and maximum team sizes.");
        return;
      }
    }

    setSaving(true);

    const body = {
      title: form.title,
      description: form.description,
      category: form.category,
      venue: form.venue,
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
      registration_deadline: form.registration_deadline,
      capacity: Number(form.capacity),

      payment_type: form.payment_type,
      registration_fee:
        form.payment_type === "Free"
          ? 0
          : Number(form.registration_fee),

      participation_type: form.participation_type,

      min_team_size:
        form.participation_type === "Individual"
          ? 1
          : Number(form.min_team_size),

      max_team_size:
        form.participation_type === "Individual"
          ? 1
          : Number(form.max_team_size),
    };

    try {
      if (id) {
        await api.put(`/events/${id}`, {
          ...body,
          status: form.status,
        });
      } else {
        await api.post("/events", body);
      }

      navigate("/admin/events");
    } catch (err) {
      setMessage(errMsg(err));
      setErrors(fieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

  const input = (name, label, type = "text", extra = {}) => (
    <div className="col-md-6">
      <label className="form-label">{label}</label>

      <input
        className={`form-control ${errors[name] ? "is-invalid" : ""}`}
        type={type}
        name={name}
        value={form[name] ?? ""}
        onChange={change}
        {...extra}
      />

      {errors[name] && (
        <div className="invalid-feedback">{errors[name]}</div>
      )}
    </div>
  );

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body">

        <h3 className="mb-3">
          {id ? "Edit Event" : "Add Event"}
        </h3>

        {message && (
          <div className="alert alert-danger">{message}</div>
        )}

        <form className="row g-3" onSubmit={submit}>

          {input("title", "Title *")}
          {input("category", "Category (e.g. Workshop)")}
          {input("venue", "Venue *")}
          {input("capacity", "Capacity *", "number", { min: 1 })}
          {input("date", "Event date *", "date")}
          {input("registration_deadline", "Registration deadline *", "date")}
          {input("start_time", "Start time *", "time")}
          {input("end_time", "End time *", "time")}

          <div className="col-12">
            <label className="form-label">Description</label>

            <textarea
              className="form-control"
              rows="3"
              name="description"
              value={form.description ?? ""}
              onChange={change}
            />
          </div>

          {/* Payment Type */}
          <div className="col-md-6">
            <label className="form-label">Payment Type *</label>

            <select
              className="form-select"
              name="payment_type"
              value={form.payment_type}
              onChange={change}
            >
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          {/* Registration Fee */}
          {form.payment_type === "Paid" && (
            <div className="col-md-6">
              <label className="form-label">
                Registration Fee (₹) *
              </label>

              <input
                className={`form-control ${
                  errors.registration_fee ? "is-invalid" : ""
                }`}
                type="number"
                name="registration_fee"
                min="1"
                value={form.registration_fee}
                onChange={change}
                required
              />

              {errors.registration_fee && (
                <div className="invalid-feedback">
                  {errors.registration_fee}
                </div>
              )}
            </div>
          )}

          {/* Participation Type */}
          <div className="col-md-6">
            <label className="form-label">
              Participation Type *
            </label>

            <select
              className="form-select"
              name="participation_type"
              value={form.participation_type}
              onChange={change}
            >
              <option value="Individual">Individual</option>
              <option value="Team">Team</option>
              <option value="Both">Both</option>
            </select>
          </div>

          {/* Team Size */}
          {form.participation_type !== "Individual" && (
            <>
              <div className="col-md-6">
                <label className="form-label">
                  Minimum Team Size *
                </label>

                <input
                  className="form-control"
                  type="number"
                  name="min_team_size"
                  min="2"
                  value={form.min_team_size}
                  onChange={change}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">
                  Maximum Team Size *
                </label>

                <input
                  className="form-control"
                  type="number"
                  name="max_team_size"
                  min="2"
                  value={form.max_team_size}
                  onChange={change}
                  required
                />
              </div>
            </>
          )}

          {/* Event Status */}
          {id && (
            <div className="col-md-6">
              <label className="form-label">Status</label>

              <select
                className="form-select"
                name="status"
                value={form.status}
                onChange={change}
              >
                <option value="open">open</option>
                <option value="closed">closed</option>
              </select>
            </div>
          )}

          <div className="col-12 d-flex gap-2">

            <button className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate("/admin/events")}
            >
              Back
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}
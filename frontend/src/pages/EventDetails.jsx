
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";
import { errMsg, fmtDate, badge } from "../services/utils";

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [selectedType, setSelectedType] = useState("Individual");
  const [teamName, setTeamName] = useState("");
  const [teamMembers, setTeamMembers] = useState([
    { name: "", email: "" }
  ]);

  const load = async () => {
    try {
      const res = await api.get(`/events/${id}`);
      const data = res.data.data.event;

      setEvent(data);

      if (data.participation_type === "Team") {
        setSelectedType("Team");
      } else {
        setSelectedType("Individual");
      }
    } catch (err) {
      setError(errMsg(err));
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const addMember = () => {
    const maxMembers = (event.max_team_size || 4) - 1;

    if (teamMembers.length >= maxMembers) return;

    setTeamMembers([
      ...teamMembers,
      { name: "", email: "" }
    ]);
  };

  const removeMember = (index) => {
    setTeamMembers(
      teamMembers.filter((_, i) => i !== index)
    );
  };

  const updateMember = (index, field, value) => {
    const updated = [...teamMembers];
    updated[index][field] = value;
    setTeamMembers(updated);
  };

  // Registration
  const register = async () => {
    setBusy(true);

    try {
      const payload = {
        participation_type: selectedType
      };

      if (selectedType === "Team") {
        payload.team_name = teamName;
        payload.team_members = teamMembers;
      }

      // Paid event - Demo payment page
      if (paymentType === "Paid") {
        navigate(`/events/${id}/payment`, {
          state: {
            event,
            registrationData: payload
          }
        });

        return;
      }

      // Free event - Direct registration
      const res = await api.post(
        `/events/${id}/register`,
        payload
      );

      setMsg({
        type: "success",
        text: `Registered successfully! Seats left: ${res.data.data.seats_left}`
      });

      setTeamName("");
      setTeamMembers([{ name: "", email: "" }]);

      await load();

    } catch (err) {
      setMsg({
        type: "danger",
        text: errMsg(err)
      });
    } finally {
      setBusy(false);
    }
  };

  // Cancel registration
  const cancel = async () => {
    if (!window.confirm("Cancel your registration?")) return;

    try {
      await api.patch(
        `/registrations/${event.my_registration.id}/cancel`
      );

      setMsg({
        type: "success",
        text: "Registration cancelled"
      });

      await load();

    } catch (err) {
      setMsg({
        type: "danger",
        text: errMsg(err)
      });
    }
  };

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!event) {
    return <p>Loading...</p>;
  }

  const mine = event.my_registration;
  const active = mine && mine.status !== "Cancelled";

  const paymentType = event.payment_type || "Free";
  const registrationFee = event.registration_fee ?? 0;

  const participationType =
    event.participation_type || "Individual";

  let reason = "";

  if (event.status === "cancelled") {
    reason = "This event is cancelled";
  } else if (event.status === "closed") {
    reason = "Registration is closed";
  } else if (event.is_full) {
    reason = "Event is full";
  } else if (!event.registration_open) {
    reason = "Registration deadline has passed";
  }

  return (
    <div className="detail-panel">

      <Alert msg={msg} onClose={() => setMsg(null)} />

      <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
        <div>
          <div className="eyebrow">Event details</div>
          <h2>{event.title}</h2>
        </div>

        <span className={`badge bg-${badge(event.status)}`}>
          {event.status}
        </span>
      </div>

      <span className="badge bg-info text-dark mb-3">
        {event.category}
      </span>

      <p>{event.description || "No description provided."}</p>

      {/* Payment Information */}
      <div className="mb-4 p-3 rounded bg-light">
        <strong className="d-block mb-2">
          Registration Fee
        </strong>

        {paymentType === "Paid" ? (
          <>
            <span className="badge bg-warning text-dark fs-6">
              PAID
            </span>
            <h4 className="mt-2">₹{registrationFee}</h4>
          </>
        ) : (
          <>
            <span className="badge bg-success fs-6">
              FREE
            </span>
            <h5 className="mt-2">No registration fee</h5>
          </>
        )}
      </div>

      {/* Participation Information */}
      <div className="mb-4 p-3 rounded bg-light">
        <strong className="d-block mb-2">
          Participation Type
        </strong>

        <span className="badge bg-primary">
          {participationType}
        </span>

        {participationType !== "Individual" && (
          <div className="mt-2">
            <strong>Team Size</strong>
            <p className="mb-0">
              Minimum: {event.min_team_size} members
            </p>
            <p className="mb-0">
              Maximum: {event.max_team_size} members
            </p>
          </div>
        )}
      </div>

      {/* Event Details */}
      <div className="row g-3 my-3">

        <div className="col-md-4">
          <div className="detail-meta">
            <strong>Venue</strong>
            <span>{event.venue}</span>
          </div>
        </div>

        <div className="col-md-4">
          <div className="detail-meta">
            <strong>Date & time</strong>
            <span>
              {fmtDate(event.date)} · {event.start_time} – {event.end_time}
            </span>
          </div>
        </div>

        <div className="col-md-4">
          <div className="detail-meta">
            <strong>Registration deadline</strong>
            <span>{fmtDate(event.registration_deadline)}</span>
          </div>
        </div>

        <div className="col-md-4">
          <div className="detail-meta">
            <strong>Total capacity</strong>
            <span>{event.capacity} participants</span>
          </div>
        </div>

        <div className="col-md-4">
          <div className="detail-meta">
            <strong>Seats remaining</strong>
            <span>{event.seats_left}</span>
          </div>
        </div>

      </div>

      {/* Login */}
      {!user && (
        <Link className="btn btn-primary" to="/login">
          Login to register
        </Link>
      )}

      {/* Admin */}
      {user?.role === "admin" && (
        <Link
          className="btn btn-outline-primary"
          to={`/admin/events/form/${event.id}`}
        >
          Edit event
        </Link>
      )}

      {/* Participant Registration */}
      {user?.role === "participant" && (
        active ? (
          <div className="d-flex align-items-center gap-3">
            <span>
              Your status:
              <span className={`badge bg-${badge(mine.status)} ms-2`}>
                {mine.status}
              </span>
            </span>

            <button
              className="btn btn-outline-danger btn-sm"
              onClick={cancel}
            >
              Cancel registration
            </button>
          </div>
        ) : event.registration_open ? (

          <div className="mt-4">

            {/* Individual / Team selection */}
            {participationType === "Both" && (
              <div className="mb-3">
                <h5>Choose Registration Type</h5>

                <button
                  className={`btn me-2 ${
                    selectedType === "Individual"
                      ? "btn-primary"
                      : "btn-outline-primary"
                  }`}
                  onClick={() => setSelectedType("Individual")}
                >
                  Individual
                </button>

                <button
                  className={`btn ${
                    selectedType === "Team"
                      ? "btn-primary"
                      : "btn-outline-primary"
                  }`}
                  onClick={() => setSelectedType("Team")}
                >
                  Team
                </button>
              </div>
            )}

            {/* Team Form */}
            {selectedType === "Team" && (
              <div className="border rounded p-3 mb-3">

                <h5>Team Registration</h5>

                <div className="mb-3">
                  <label className="form-label">
                    Team Name
                  </label>

                  <input
                    type="text"
                    className="form-control"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Enter team name"
                  />
                </div>

                <div className="mb-3">
                  <strong>Team Leader</strong>
                  <p className="mb-0">
                    {user.name}
                  </p>
                  <p className="text-muted">
                    {user.email}
                  </p>
                </div>

                <h6>Other Team Members</h6>

                {teamMembers.map((member, index) => (
                  <div className="row g-2 mb-3" key={index}>

                    <div className="col-md-5">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Member name"
                        value={member.name}
                        onChange={(e) =>
                          updateMember(index, "name", e.target.value)
                        }
                      />
                    </div>

                    <div className="col-md-5">
                      <input
                        type="email"
                        className="form-control"
                        placeholder="Member email"
                        value={member.email}
                        onChange={(e) =>
                          updateMember(index, "email", e.target.value)
                        }
                      />
                    </div>

                    <div className="col-md-2">
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => removeMember(index)}
                        disabled={teamMembers.length === 1}
                      >
                        Remove
                      </button>
                    </div>

                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={addMember}
                  disabled={
                    teamMembers.length >=
                    (event.max_team_size || 4) - 1
                  }
                >
                  + Add Member
                </button>

                <p className="text-muted mt-2">
                  Total members including leader: {teamMembers.length + 1}
                </p>

              </div>
            )}

            <button
              className="btn btn-primary"
              onClick={register}
              disabled={busy}
            >
              {busy ? "Registering..." : "Register"}
            </button>

          </div>

        ) : (
          <button className="btn btn-secondary" disabled>
            {reason}
          </button>
        )
      )}

    </div>
  );
}
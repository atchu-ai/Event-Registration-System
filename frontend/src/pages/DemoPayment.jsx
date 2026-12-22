
import React, { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

export default function DemoPayment() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const event = location.state?.event;
  const registrationData = location.state?.registrationData;

  const [method, setMethod] = useState("UPI");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  // Redirect if payment page is opened without registration details
  if (!event || !registrationData) {
    return (
      <div className="container py-5 text-center">
        <h4>Registration details not found</h4>
        <p>Please go back and register again.</p>
        <Link to={`/events/${id}`} className="btn btn-primary">
          Back to Event
        </Link>
      </div>
    );
  }

  const teamSize = registrationData.team_members
    ? registrationData.team_members.length + 1
    : 1;

  const fee = Number(event.registration_fee || 0);
  const totalAmount = fee * teamSize;

  const handlePayment = async (result) => {
    try {
      setBusy(true);
      setError("");

      const response = await api.post(`/events/${id}/demo-payment`, {
        ...registrationData,
        payment_method: method,
        payment_result: result,
      });

      if (result === "Success") {
        setReceipt(response.data?.data || response.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Payment failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  if (receipt) {
    return (
      <div className="container py-5">
        <div className="card shadow-sm mx-auto p-4" style={{ maxWidth: "550px" }}>
          <div className="text-center">
            <h2 className="text-success">Payment Successful!</h2>
            <p>Your event registration is completed.</p>
          </div>

          <hr />

          <p><strong>Event:</strong> {event.title}</p>
          <p><strong>Payment Method:</strong> {method}</p>
          <p><strong>Team Members:</strong> {teamSize}</p>
          <p><strong>Total Amount:</strong> ₹{totalAmount}</p>
          <p><strong>Payment Status:</strong> Success</p>
          <p><strong>Transaction ID:</strong>{" "}
            {receipt.transaction_id || receipt.payment?.transaction_id || "Demo Transaction"}
          </p>

          <div className="alert alert-info mt-3">
            This is a demo payment. No real money has been transferred.
          </div>

          <Link to="/my-registrations" className="btn btn-primary w-100">
            View My Registrations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="card shadow-sm mx-auto p-4" style={{ maxWidth: "550px" }}>
        <h3 className="mb-3">Demo Payment</h3>

        <div className="alert alert-warning">
          Demo mode only. No real money will be deducted.
        </div>

        <h5>{event.title}</h5>

        <p className="mb-1">
          Registration Fee: ₹{fee} per participant
        </p>

        <p className="mb-1">
          Number of Participants: {teamSize}
        </p>

        <h4 className="my-3">
          Total Amount: ₹{totalAmount}
        </h4>

        <hr />

        <h5>Select Payment Method</h5>

        {["UPI", "Card", "Net Banking"].map((item) => (
          <label
            key={item}
            className="d-flex align-items-center gap-2 border rounded p-3 mb-2"
            style={{ cursor: "pointer" }}
          >
            <input
              type="radio"
              name="payment"
              value={item}
              checked={method === item}
              onChange={(e) => setMethod(e.target.value)}
            />
            {item}
          </label>
        ))}

        {error && (
          <div className="alert alert-danger mt-3">
            {error}
          </div>
        )}

        <button
          className="btn btn-success w-100 mt-3"
          onClick={() => handlePayment("Success")}
          disabled={busy}
        >
          {busy ? "Processing..." : `Pay ₹${totalAmount} (Demo)`}
        </button>

        <button
          className="btn btn-outline-danger w-100 mt-2"
          onClick={() => handlePayment("Failed")}
          disabled={busy}
        >
          Simulate Failed Payment
        </button>

        <Link
          to={`/events/${id}`}
          className="btn btn-light w-100 mt-2"
        >
          Cancel
        </Link>
      </div>
    </div>
  );
}
import { useEffect, useState } from "react";
import api from "../../services/api";
import { errMsg } from "../../services/utils";

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/dashboard")
      .then((r) => setD(r.data.data))
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!d) {
    return <p className="loading-text">Loading dashboard...</p>;
  }

  const cards = [
    {
      label: "Total Events",
      value: d.total_events,
      icon: "✳",
      color: "purple",
      note: "All events in your portal"
    },
    {
      label: "Upcoming Events",
      value: d.upcoming_events,
      icon: "◷",
      color: "blue",
      note: "Scheduled ahead"
    },
    {
      label: "Participants",
      value: d.total_participants,
      icon: "♙",
      color: "green",
      note: "Registered members"
    },
    {
      label: "Registered",
      value: d.registrations_by_status.Registered,
      icon: "↗",
      color: "orange",
      note: "Awaiting approval"
    },
    {
      label: "Approved",
      value: d.registrations_by_status.Approved,
      icon: "✓",
      color: "teal",
      note: "Confirmed attendees"
    },
    {
      label: "Cancelled",
      value: d.registrations_by_status.Cancelled,
      icon: "×",
      color: "red",
      note: "Cancelled bookings"
    }
  ];

  return (
    <>
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow">Workspace Overview</div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Welcome back! Here's what's happening across your events.
          </p>
        </div>

        <span className="live-badge">
          <span className="live-dot"></span>
          Live Overview
        </span>
      </div>

      <div className="row g-4">
        {cards.map((card) => (
          <div className="col-sm-6 col-xl-4" key={card.label}>
            <div className={`dashboard-stat-card ${card.color}`}>
              <div className="dashboard-card-top">
                <span className="dashboard-card-label">
                  {card.label}
                </span>

                <span className="dashboard-card-icon">
                  {card.icon}
                </span>
              </div>

              <div className="dashboard-card-value">
                {card.value ?? 0}
              </div>

              <div className="dashboard-card-note">
                {card.note}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-insight">
        <div className="insight-icon">✦</div>

        <div className="insight-content">
          <div className="eyebrow">Quick Insight</div>

          <h5>Your event operations at a glance</h5>

          <p>
            Use the navigation to manage events, review participant
            registrations, approve attendees and generate event reports.
          </p>
        </div>
      </div>
    </>
  );
}
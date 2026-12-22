import { useEffect, useState } from "react";
import api from "../../services/api";
import { errMsg, fmtDate, badge } from "../../services/utils";
import * as XLSX from "xlsx";

export default function Reports() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/reports/registrations")
      .then((r) => setRows(r.data.data.report))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, []);

  const sum = (k) =>
    rows.reduce((a, r) => a + Number(r[k] || 0), 0);

  // Download Excel Report
  const downloadExcel = () => {
    const reportData = rows.map((r) => ({
      "Event Name": r.title,
      "Event Date": fmtDate(r.date),
      "Event Status": r.status,
      "Capacity": r.capacity,
      "Registered Participants": r.registered,
      "Approved Participants": r.approved,
      "Cancelled Participants": r.cancelled,
      "Seats Left": r.seats_left,
    }));

    // Add total row
    reportData.push({
      "Event Name": "TOTAL",
      "Event Date": "",
      "Event Status": "",
      "Capacity": sum("capacity"),
      "Registered Participants": sum("registered"),
      "Approved Participants": sum("approved"),
      "Cancelled Participants": sum("cancelled"),
      "Seats Left": sum("seats_left"),
    });

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Registration Report"
    );

    XLSX.writeFile(workbook, "Event_Registration_Report.xlsx");
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="mb-0">Registration Report</h3>

        <button
          className="btn btn-success"
          onClick={downloadExcel}
          disabled={loading || rows.length === 0}
        >
          <i className="bi bi-file-earmark-excel me-2"></i>
          Download Excel
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="table-responsive bg-white rounded shadow-sm">
          <table className="table align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Status</th>
                <th>Capacity</th>
                <th>Registered</th>
                <th>Approved</th>
                <th>Cancelled</th>
                <th>Seats left</th>
              </tr>
            </thead>

            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan="8" className="text-center text-muted">
                    No events
                  </td>
                </tr>
              )}

              {rows.map((r) => (
                <tr key={r.event_id}>
                  <td>{r.title}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td>
                    <span className={`badge bg-${badge(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>{r.capacity}</td>
                  <td>{r.registered}</td>
                  <td>{r.approved}</td>
                  <td>{r.cancelled}</td>
                  <td className="fw-bold">{r.seats_left}</td>
                </tr>
              ))}
            </tbody>

            {rows.length > 0 && (
              <tfoot className="table-light fw-bold">
                <tr>
                  <td colSpan="3">Total</td>
                  <td>{sum("capacity")}</td>
                  <td>{sum("registered")}</td>
                  <td>{sum("approved")}</td>
                  <td>{sum("cancelled")}</td>
                  <td>{sum("seats_left")}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </>
  );
}
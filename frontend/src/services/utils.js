export const errMsg = (err) =>
  err.response?.data?.message ||
  (err.request ? "Cannot reach the server. Is the backend running?" : "Something went wrong");

export const fieldErrors = (err) => err.response?.data?.errors || {};

export const fmtDate = (d) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }) : "-";

export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString() : "-");

export const badge = (s) =>
  ({
    Registered: "warning text-dark",
    Approved: "success",
    Cancelled: "secondary",
    open: "success",
    closed: "dark",
    cancelled: "danger",
  }[s] || "secondary");

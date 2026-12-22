
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import AdminLayout from "./components/AdminLayout";
import ProtectedRoute from "./routes/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import EventList from "./pages/EventList";
import EventDetails from "./pages/EventDetails";
import DemoPayment from "./pages/DemoPayment";
import MyRegistrations from "./pages/MyRegistrations";
import Dashboard from "./pages/admin/Dashboard";
import AdminEvents from "./pages/admin/AdminEvents";
import EventForm from "./pages/admin/EventForm";
import AdminRegistrations from "./pages/admin/AdminRegistrations";
import AdminParticipants from "./pages/admin/AdminParticipants";
import Reports from "./pages/admin/Reports";

const admin = (el) => <ProtectedRoute role="admin">{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Login />} />

      <Route path="/admin" element={admin(<AdminLayout />)}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="events" element={<AdminEvents />} />
        <Route path="events/form" element={<EventForm />} />
        <Route path="events/form/:id" element={<EventForm />} />
        <Route path="registrations" element={<AdminRegistrations />} />
        <Route path="participants" element={<AdminParticipants />} />
        <Route path="reports" element={<Reports />} />
      </Route>

      <Route element={<Layout />}>
        <Route path="/" element={<EventList />} />
        <Route path="/events/:id" element={<EventDetails />} />
        <Route path="/events/:id/payment" element={<ProtectedRoute role="participant"><DemoPayment /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/my-registrations" element={<ProtectedRoute role="participant"><MyRegistrations /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
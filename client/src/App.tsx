import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { AppShell } from "./components/layout/AppShell";
import { FullScreenSpinner } from "./components/ui/Spinner";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WeekPlanner from "./pages/WeekPlanner";
import DayDetail from "./pages/DayDetail";
import Metrics from "./pages/Metrics";
import Settings from "./pages/Settings";

export default function App() {
  const { isAuthed, isLoading } = useAuth();

  if (isLoading) return <FullScreenSpinner />;

  if (!isAuthed) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<AppShell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/plan" element={<WeekPlanner />} />
        <Route path="/plan/:weekStart/:day" element={<DayDetail />} />
        <Route path="/metrics" element={<Metrics />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

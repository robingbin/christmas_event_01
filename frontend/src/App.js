import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicDisplay from "@/pages/PublicDisplay";
import LoginPage from "@/pages/LoginPage";
import RegistrationPage from "@/pages/RegistrationPage";
import JudgePage from "@/pages/JudgePage";
import AdminDashboard from "@/pages/AdminDashboard";
import JoinPage from "@/pages/JoinPage";
import StagePage from "@/pages/StagePage";
import GateQrPage from "@/pages/GateQrPage";
import { PANELS } from "@/lib/api";
import { Toaster } from "@/components/ui/sonner";
import "@/App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicDisplay />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/app" element={<Navigate to="/login" replace />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/stage" element={<StagePage />} />
        <Route path={`${PANELS.registration}/gate`} element={<ProtectedRoute role="registration"><GateQrPage /></ProtectedRoute>} />
        <Route path={PANELS.registration} element={<ProtectedRoute role="registration"><RegistrationPage /></ProtectedRoute>} />
        <Route path={PANELS.judge} element={<ProtectedRoute role="judge"><JudgePage /></ProtectedRoute>} />
        <Route path={PANELS.admin} element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-center" richColors />
    </BrowserRouter>
  );
}

export default App;

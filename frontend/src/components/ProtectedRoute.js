import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-evergreen" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    // redirect based on role
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "registration") return <Navigate to="/register-panel" replace />;
    if (user.role === "judge") return <Navigate to="/judge" replace />;
    return <Navigate to="/login" replace />;
  }
  return children;
}

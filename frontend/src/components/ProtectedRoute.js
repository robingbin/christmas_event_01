import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import LoginPage from "@/pages/LoginPage";
import { Loader2 } from "lucide-react";

function Gate({ role, children }) {
  const { user, login } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-evergreen" />
      </div>
    );
  }
  return user ? children : <LoginPage role={role} onLogin={login} />;
}

/** A panel for one role and for admin. Anyone else gets the panel's own login form. */
export default function ProtectedRoute({ role, children }) {
  return (
    <AuthProvider role={role} key={role}>
      <Gate role={role}>{children}</Gate>
    </AuthProvider>
  );
}

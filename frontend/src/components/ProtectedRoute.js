import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import LoginPage from "@/pages/LoginPage";
import { Loader2 } from "lucide-react";
import { OFFLINE_MESSAGE } from "@/lib/api";

function Gate({ role, children }) {
  const { user, offline, login } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-evergreen" />
        {offline && <p className="text-base text-evergreen max-w-xs" data-testid="auth-offline">{OFFLINE_MESSAGE}</p>}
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

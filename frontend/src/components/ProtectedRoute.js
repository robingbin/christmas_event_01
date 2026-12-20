import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, Lock } from "lucide-react";

export default function ProtectedRoute({ roles, children }) {
  const { user, logout } = useAuth();
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-evergreen" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="min-h-screen cream-bg flex items-center justify-center p-4" data-testid="wrong-role">
        <div className="w-full max-w-sm rounded-xl border border-gold/30 bg-white p-6 text-center shadow-md space-y-4">
          <Lock className="w-8 h-8 mx-auto text-gold" />
          <h1 className="font-serif text-2xl font-bold text-evergreen">This page needs another login</h1>
          <p className="text-evergreen/70">
            You are logged in as <b>{user.username}</b>. Log in as {roles.join(" or ")} to open this page.
          </p>
          <Button onClick={logout} className="w-full bg-evergreen hover:bg-evergreenDark text-cream" data-testid="wrong-role-switch-btn">
            Log in with another account
          </Button>
          <Button asChild variant="outline" className="w-full border-evergreen/20 text-evergreen">
            <Link to="/app" data-testid="wrong-role-back-link">Back to my page</Link>
          </Button>
        </div>
      </div>
    );
  }
  return children;
}

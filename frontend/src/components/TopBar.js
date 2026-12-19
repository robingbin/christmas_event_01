import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import LiveBadge from "@/components/LiveBadge";
import { LogOut, TreePine, Monitor } from "lucide-react";

export default function TopBar({ title, subtitle, showDisplayLink = true }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const onLogout = () => {
    logout();
    nav("/login");
  };

  return (
    <header className="christmas-lights bg-white/80 backdrop-blur-md border-b border-evergreen/10 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-evergreen flex items-center justify-center border border-gold/50 flex-shrink-0">
          <TreePine className="w-5 h-5 text-gold" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-serif text-lg md:text-xl text-evergreen font-bold truncate">{title}</h1>
          {subtitle && <p className="text-xs text-evergreen/60 truncate">{subtitle}</p>}
        </div>
        <LiveBadge />
        {user && (
          <div className="hidden sm:flex items-center gap-2 text-sm text-evergreen/70 mr-2">
            <span className="font-medium">{user.username}</span>
            <span className="px-2 py-0.5 rounded-full bg-gold/20 text-gold text-xs font-medium capitalize">
              {user.role}
            </span>
          </div>
        )}
        <Link to="/" target="_blank" className={showDisplayLink ? "" : "hidden"}>
          <Button variant="outline" size="sm" className="border-evergreen/20 text-evergreen hover:bg-evergreen/5" data-testid="topbar-public-display-link">
            <Monitor className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">Display</span>
          </Button>
        </Link>
        {user && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onLogout}
            data-testid="topbar-logout-btn"
            className="text-cranberry hover:bg-cranberry/10"
          >
            <LogOut className="w-4 h-4 mr-1" /> <span className="hidden sm:inline">Logout</span>
          </Button>
        )}
      </div>
    </header>
  );
}

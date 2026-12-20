import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import SnowLayer from "@/components/SnowLayer";
import api, { apiErrorMessage, setToken, PANELS } from "@/lib/api";
import { TreePine, Lock, User } from "lucide-react";
import { toast } from "sonner";

const TITLES = { admin: "Admin Login", registration: "Registration Login", judge: "Judge Login" };

/** With a role: the login form of that panel. Without: sends each person to their own panel. */
export default function LoginPage({ role, onLogin }) {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { username: username.trim(), password });
      if (role && data.user.role !== role && data.user.role !== "admin") {
        toast.error("This account can't open this page");
        return;
      }
      toast.success(`Welcome, ${data.user.username}`);
      if (role) {
        onLogin(data);
      } else {
        setToken(data.user.role, data.token);
        nav(PANELS[data.user.role]);
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bokeh-bg relative flex items-center justify-center px-4 py-10">
      <SnowLayer count={25} color="#FDFBF7" />
      <Card className="relative z-10 w-full max-w-md bg-cream/95 backdrop-blur-xl border border-gold/30 shadow-2xl p-8 md:p-10 christmas-lights animate-fade-in-up">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-evergreen flex items-center justify-center mb-3 border-2 border-gold">
            <TreePine className="w-9 h-9 text-gold" />
          </div>
          <h1 className="font-serif text-3xl text-evergreen font-bold">{TITLES[role] || "Sign In"}</h1>
          <p className="text-sm text-evergreen/60 mt-1">Christmas Competition Portal</p>
        </div>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-evergreen font-medium">Username</Label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-evergreen/40" />
              <Input
                id="username"
                data-testid="login-username-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={role || "Username"}
                className="pl-10 bg-white border-evergreen/20 focus:border-gold focus:ring-gold h-11"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-evergreen font-medium">Password</Label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-evergreen/40" />
              <Input
                id="password"
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 bg-white border-evergreen/20 focus:border-gold focus:ring-gold h-11"
                required
              />
            </div>
          </div>
          <Button
            type="submit"
            disabled={loading}
            data-testid="login-submit-btn"
            className="w-full h-12 bg-evergreen hover:bg-evergreenDark text-cream font-medium rounded-xl shadow-lg border border-gold/40 hover:border-gold transition-all text-base"
          >
            {loading ? "Signing in…" : "Sign In"}
          </Button>
        </form>
        <div className="mt-6 pt-5 border-t border-evergreen/10 text-xs text-evergreen/50 text-center space-y-1">
          <div>Public display: <a href="/" className="text-cranberry hover:underline">/</a></div>
        </div>
      </Card>
    </div>
  );
}

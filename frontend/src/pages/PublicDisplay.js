import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, TreePine, Star, Bell, Gift, Snowflake } from "lucide-react";

function SparkleBurst({ className = "" }) {
  return (
    <div className={`pointer-events-none absolute ${className}`}>
      <Sparkles className="w-6 h-6 text-gold animate-twinkle" />
    </div>
  );
}

function TokenCard({ reg, size = "xl", label, tamil, accent = "#D4AF37" }) {
  if (!reg) {
    return (
      <Card className="bg-evergreen/40 border border-gold/25 backdrop-blur-md p-8 md:p-12 text-center animate-fade-in-up relative overflow-hidden">
        <div className="flex items-center justify-center gap-2 text-gold/70 mb-2">
          <Bell className="w-5 h-5 animate-twinkle" />
          <span className="font-serif italic text-2xl md:text-3xl tracking-wide">{label}</span>
          <Bell className="w-5 h-5 animate-twinkle" style={{ animationDelay: "0.4s" }} />
        </div>
        <div className="text-cream/50 mt-3 text-lg" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
        <div className="text-cream/40 italic mt-4">— Waiting for participant —</div>
      </Card>
    );
  }
  const tokenSize = size === "xl"
    ? "text-[14vw] md:text-[11rem] lg:text-[14rem]"
    : "text-[9vw] md:text-[6.5rem] lg:text-[8rem]";
  return (
    <Card
      className="bg-gradient-to-br from-evergreen/70 via-evergreenDark/80 to-evergreen/60 border-2 border-gold backdrop-blur-xl p-6 md:p-10 text-center relative overflow-hidden animate-fade-in-up"
      style={{ boxShadow: `0 0 60px ${accent}55, inset 0 0 40px rgba(212,175,55,0.08)` }}
      data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-card`}
    >
      {/* Corner sparkles */}
      <SparkleBurst className="top-3 left-3" />
      <SparkleBurst className="top-3 right-3" />
      <SparkleBurst className="bottom-3 left-3" />
      <SparkleBurst className="bottom-3 right-3" />

      {/* Label with jingle bells */}
      <div className="relative flex items-center justify-center gap-3 md:gap-4 text-gold uppercase mb-3 md:mb-4">
        <Bell className="w-6 h-6 md:w-8 md:h-8 animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.6)]" />
        <div>
          <div className="font-serif italic font-bold text-2xl md:text-4xl tracking-[0.25em]">
            {label}
          </div>
          <div className="text-cranberry text-xs md:text-sm mt-0.5" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
        </div>
        <Bell className="w-6 h-6 md:w-8 md:h-8 animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.6)]" style={{ animationDelay: "0.5s" }} />
      </div>

      {/* HUGE token */}
      <div
        className={`${tokenSize} font-serif font-black text-gold token-glow leading-[0.9] tracking-tighter whitespace-nowrap`}
        style={{ textShadow: "0 0 40px rgba(212,175,55,0.7), 0 0 80px rgba(212,175,55,0.4), 0 4px 20px rgba(0,0,0,0.5)" }}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-token`}
      >
        {reg.token}
      </div>
    </Card>
  );
}

export default function PublicDisplay() {
  const [state, setState] = useState({ settings: {}, now: null, next: null, waiting: [], completed: [] });

  const loadState = async () => {
    try {
      const { data } = await api.get("/public/state");
      setState(data);
    } catch (e) {
      console.error("Failed to load public state", e);
    }
  };

  useEffect(() => {
    loadState();
    const sock = getSocket();
    const handler = () => loadState();
    sock.on("update", handler);
    sock.on("connect", handler);
    return () => {
      sock.off("update", handler);
      sock.off("connect", handler);
    };
  }, []);

  const title = state.settings?.event_title || "";

  return (
    <div className="min-h-screen bokeh-bg text-cream relative overflow-x-hidden">
      <SnowLayer count={45} color="#FDFBF7" />

      {/* Header */}
      <header className="relative z-10 christmas-lights bg-evergreenDark/85 backdrop-blur-md py-6 px-4 md:px-10">
        <div className="max-w-[1800px] mx-auto flex items-center gap-4 md:gap-6">
          <div className="flex-shrink-0 relative">
            <div className="absolute -inset-1 rounded-full bg-gold/30 blur-md animate-pulse-gold" />
            <div className="relative w-16 h-16 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-cranberry to-cranberryDark border-4 border-gold flex items-center justify-center shadow-2xl">
              {state.settings?.logo_url ? (
                <img src={state.settings.logo_url} alt="logo" className="w-full h-full rounded-full object-cover" />
              ) : (
                <TreePine className="w-9 h-9 md:w-14 md:h-14 text-gold" />
              )}
            </div>
          </div>
          <div className="flex-1 relative">
            <h1
              className="font-serif font-black text-transparent bg-clip-text text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl leading-tight tracking-tight"
              style={{
                fontFamily: '"Noto Sans Tamil", "Playfair Display", serif',
                backgroundImage: 'linear-gradient(135deg, #FDFBF7 0%, #D4AF37 40%, #FDFBF7 60%, #D4AF37 100%)',
                textShadow: '0 2px 20px rgba(212,175,55,0.4)',
              }}
              data-testid="public-event-title"
            >
              {title}
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-3 text-gold flex-shrink-0">
            <Star className="w-7 h-7 fill-gold animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.8)]" />
            <Sparkles className="w-8 h-8 animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.8)]" style={{ animationDelay: "0.3s" }} />
            <Bell className="w-7 h-7 animate-twinkle drop-shadow-[0_0_10px_rgba(158,27,34,0.8)] text-cranberry" style={{ animationDelay: "0.6s" }} />
            <Gift className="w-7 h-7 fill-cranberry text-gold animate-twinkle" style={{ animationDelay: "0.9s" }} />
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="relative z-10 max-w-[1800px] mx-auto px-4 md:px-10 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* NOW + NEXT */}
        <section className="lg:col-span-8 flex flex-col gap-6 md:gap-8">
          <TokenCard reg={state.now} label="Now Performing" tamil="இப்போ நடத்துவது" size="xl" accent="#D4AF37" />
          <TokenCard reg={state.next} label="Next" tamil="அடுத்தது" size="md" accent="#9E1B22" />
        </section>

        {/* Waiting list */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <Card className="bg-gradient-to-b from-cranberry/20 via-evergreen/40 to-evergreen/50 border-2 border-gold/40 backdrop-blur-md p-5 md:p-6 flex-1 min-h-[400px] relative overflow-hidden">
            <SparkleBurst className="top-3 right-3" />
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Snowflake className="w-6 h-6 text-gold animate-twinkle" />
                <h2 className="font-serif font-bold text-3xl md:text-4xl text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #D4AF37, #FDFBF7, #D4AF37)' }}>
                  Waiting
                </h2>
              </div>
              <Badge className="bg-gold text-evergreenDark hover:bg-gold font-bold text-base px-3" data-testid="public-waiting-count">
                {state.waiting.length}
              </Badge>
            </div>
            <div className="text-sm uppercase tracking-widest text-cranberry/90 mb-3 font-semibold" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
              காத்திருப்பு பட்டியல்
            </div>
            <ScrollArea className="h-[420px] pr-2">
              {state.waiting.length === 0 ? (
                <div className="text-cream/50 italic text-center py-10">No one in queue</div>
              ) : (
                <ul className="space-y-2.5" data-testid="public-waiting-list">
                  {state.waiting.map((r, idx) => (
                    <li
                      key={r.id}
                      className="bg-evergreenDark/70 border-2 border-gold/25 rounded-xl p-3.5 flex items-center gap-3 hover:border-gold/60 transition-all"
                      style={{ animationDelay: `${idx * 40}ms` }}
                    >
                      <div className="font-serif font-black text-gold text-2xl md:text-3xl min-w-[110px] token-glow tracking-tight">
                        {r.token}
                      </div>
                      <div className="flex-1" />
                      <Badge variant="outline" className="border-cranberry/60 text-cranberry bg-cranberry/10 font-medium">
                        Waiting
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </Card>
        </aside>

        {/* Completed */}
        <section className="lg:col-span-12">
          <Card className="bg-gradient-to-r from-evergreen/50 via-cranberry/15 to-evergreen/50 border-2 border-gold/40 backdrop-blur-md p-5 md:p-7 relative overflow-hidden">
            <SparkleBurst className="top-3 left-3" />
            <SparkleBurst className="top-3 right-3" />
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Gift className="w-7 h-7 md:w-8 md:h-8 text-cranberry fill-cranberry/40" />
                <div>
                  <h2 className="font-serif font-bold text-3xl md:text-4xl text-transparent bg-clip-text" style={{ backgroundImage: 'linear-gradient(135deg, #D4AF37, #FDFBF7, #9E1B22)' }}>
                    Completed
                  </h2>
                  <div className="text-sm uppercase tracking-widest text-gold/90 mt-0.5 font-semibold" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
                    முடிந்தது
                  </div>
                </div>
              </div>
              <Badge className="bg-cranberry text-cream hover:bg-cranberry font-bold text-base px-3" data-testid="public-completed-count">
                {state.completed.length}
              </Badge>
            </div>
            {state.completed.length === 0 ? (
              <div className="text-cream/50 italic text-center py-6">No completed performances yet</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3" data-testid="public-completed-list">
                {state.completed.map((r) => (
                  <div
                    key={r.id}
                    className="bg-evergreenDark/70 border-2 border-gold/30 rounded-xl p-3 text-center hover:border-gold/70 transition-all"
                  >
                    <div className="font-serif font-black text-gold text-xl md:text-2xl token-glow tracking-tight">
                      {r.token}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 text-center text-cream/50 text-sm py-6 flex items-center justify-center gap-3">
        <Bell className="w-4 h-4 text-gold animate-twinkle" />
        <span className="font-serif italic">Merry Christmas • கிறிஸ்துமஸ் வாழ்த்துக்கள்</span>
        <Sparkles className="w-4 h-4 text-cranberry animate-twinkle" style={{ animationDelay: "0.4s" }} />
      </footer>
    </div>
  );
}

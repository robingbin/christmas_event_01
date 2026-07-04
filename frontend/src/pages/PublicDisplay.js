import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, TreePine, Star, Bell, Gift, Snowflake } from "lucide-react";

function Corner({ pos }) {
  return (
    <div className={`pointer-events-none absolute ${pos}`}>
      <Sparkles className="w-6 h-6 text-gold animate-twinkle drop-shadow-[0_0_8px_rgba(212,175,55,0.8)]" />
    </div>
  );
}

function NowNextCard({ reg, size = "xl", label, tamil }) {
  const isXL = size === "xl";
  const tokenSize = isXL
    ? "text-[10vw] md:text-[7.5rem] lg:text-[9rem]"
    : "text-[7vw] md:text-[5rem] lg:text-[6rem]";
  const churchSize = isXL
    ? "text-3xl md:text-5xl lg:text-6xl"
    : "text-2xl md:text-4xl lg:text-5xl";
  const catSize = isXL ? "text-xl md:text-3xl lg:text-4xl" : "text-lg md:text-2xl lg:text-3xl";

  if (!reg) {
    return (
      <Card className="bg-white border-4 border-gold p-8 md:p-12 text-center rounded-3xl shadow-2xl relative overflow-hidden animate-fade-in-up">
        <div className="flex items-center justify-center gap-3 text-cranberry mb-2">
          <Bell className="w-6 h-6 animate-twinkle" />
          <span className="font-serif italic font-bold text-3xl md:text-4xl tracking-wide">{label}</span>
          <Bell className="w-6 h-6 animate-twinkle" style={{ animationDelay: "0.4s" }} />
        </div>
        <div className="text-cranberry/70 text-xl md:text-2xl mt-1 font-semibold" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
        <div className="text-cranberry/50 italic mt-6 text-xl">— Waiting for participant —</div>
      </Card>
    );
  }
  return (
    <Card
      className="bg-white border-4 border-gold rounded-3xl p-6 md:p-10 text-center relative overflow-hidden animate-fade-in-up"
      style={{ boxShadow: "0 0 60px rgba(212,175,55,0.55), 0 20px 60px rgba(0,0,0,0.35)" }}
      data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-card`}
    >
      <Corner pos="top-4 left-4" />
      <Corner pos="top-4 right-4" />
      <Corner pos="bottom-4 left-4" />
      <Corner pos="bottom-4 right-4" />

      {/* Label with jingle bells */}
      <div className="relative flex items-center justify-center gap-3 md:gap-4 mb-3 md:mb-4">
        <Bell className="w-7 h-7 md:w-9 md:h-9 text-cranberry animate-twinkle drop-shadow-[0_0_10px_rgba(158,27,34,0.5)]" />
        <div>
          <div className="font-serif italic font-black text-cranberry text-3xl md:text-5xl lg:text-6xl tracking-wide">
            {label}
          </div>
          <div className="text-gold text-base md:text-xl mt-1 font-bold" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
        </div>
        <Bell className="w-7 h-7 md:w-9 md:h-9 text-cranberry animate-twinkle drop-shadow-[0_0_10px_rgba(158,27,34,0.5)]" style={{ animationDelay: "0.5s" }} />
      </div>

      {/* Big token */}
      <div
        className={`${tokenSize} font-serif font-black text-transparent bg-clip-text leading-[0.95] tracking-tight whitespace-nowrap my-2`}
        style={{
          backgroundImage: "linear-gradient(180deg, #D4AF37 0%, #B8860B 55%, #D4AF37 100%)",
          filter: "drop-shadow(0 4px 15px rgba(212,175,55,0.6)) drop-shadow(0 2px 4px rgba(0,0,0,0.25))",
        }}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-token`}
      >
        {reg.token}
      </div>

      {/* Church name — big & bold in cranberry */}
      <div
        className={`${churchSize} font-serif font-bold text-cranberry leading-tight mt-3 md:mt-4 px-2`}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-church`}
      >
        {reg.church_name}
      </div>

      {/* Category — cranberry accent */}
      <div
        className={`${catSize} font-sans font-semibold text-cranberry/70 mt-2 tracking-wide`}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-category`}
      >
        {reg.category_name}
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
    <div className="min-h-screen red-christmas-bg text-cream relative overflow-x-hidden">
      <SnowLayer count={55} color="#FDFBF7" />

      {/* Header */}
      <header className="relative z-10 christmas-lights bg-cranberryDark/85 backdrop-blur-md py-6 px-4 md:px-10 border-b-4 border-gold">
        <div className="max-w-[1800px] mx-auto flex items-center gap-4 md:gap-6">
          <div className="flex-shrink-0 relative">
            <div className="absolute -inset-1 rounded-full bg-gold/40 blur-md animate-pulse-gold" />
            <div className="relative w-16 h-16 md:w-24 md:h-24 rounded-full bg-white border-4 border-gold flex items-center justify-center shadow-2xl">
              {state.settings?.logo_url ? (
                <img src={state.settings.logo_url} alt="logo" className="w-full h-full rounded-full object-cover" />
              ) : (
                <TreePine className="w-9 h-9 md:w-14 md:h-14 text-cranberry" />
              )}
            </div>
          </div>
          <div className="flex-1 relative">
            <h1
              className="font-serif font-black text-transparent bg-clip-text text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl leading-tight tracking-tight"
              style={{
                fontFamily: '"Noto Sans Tamil", "Playfair Display", serif',
                backgroundImage: 'linear-gradient(135deg, #FDFBF7 0%, #D4AF37 40%, #FDFBF7 60%, #D4AF37 100%)',
                textShadow: '0 2px 25px rgba(212,175,55,0.5)',
              }}
              data-testid="public-event-title"
            >
              {title}
            </h1>
          </div>
          <div className="hidden md:flex items-center gap-3 flex-shrink-0">
            <Star className="w-7 h-7 fill-gold text-gold animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.9)]" />
            <Sparkles className="w-8 h-8 text-gold animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.9)]" style={{ animationDelay: "0.3s" }} />
            <Bell className="w-7 h-7 text-gold animate-twinkle drop-shadow-[0_0_10px_rgba(212,175,55,0.9)]" style={{ animationDelay: "0.6s" }} />
            <Gift className="w-7 h-7 fill-gold/40 text-gold animate-twinkle" style={{ animationDelay: "0.9s" }} />
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="relative z-10 max-w-[1800px] mx-auto px-4 md:px-10 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* NOW + NEXT */}
        <section className="lg:col-span-8 flex flex-col gap-6 md:gap-8">
          <NowNextCard reg={state.now} label="Now Performing" tamil="இப்போ நடத்துவது" size="xl" />
          <NowNextCard reg={state.next} label="Next" tamil="அடுத்தது" size="md" />
        </section>

        {/* Waiting list */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <Card className="bg-white border-4 border-gold rounded-3xl p-5 md:p-6 flex-1 min-h-[420px] relative overflow-hidden shadow-2xl" style={{ boxShadow: "0 0 50px rgba(212,175,55,0.4)" }}>
            <Corner pos="top-3 right-3" />
            <Corner pos="bottom-3 left-3" />
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Snowflake className="w-7 h-7 text-cranberry animate-twinkle" />
                <h2 className="font-serif font-black text-4xl md:text-5xl text-cranberry">
                  Waiting
                </h2>
              </div>
              <Badge className="bg-cranberry text-cream hover:bg-cranberry font-bold text-lg px-4 py-1" data-testid="public-waiting-count">
                {state.waiting.length}
              </Badge>
            </div>
            <div className="text-base md:text-lg text-gold font-bold uppercase tracking-widest mb-4" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
              காத்திருப்பு பட்டியல்
            </div>
            <ScrollArea className="h-[440px] pr-2">
              {state.waiting.length === 0 ? (
                <div className="text-evergreen/50 italic text-center py-10 text-lg">No one in queue</div>
              ) : (
                <ul className="space-y-3" data-testid="public-waiting-list">
                  {state.waiting.map((r) => (
                    <li
                      key={r.id}
                      className="bg-gradient-to-r from-cream via-white to-gold/10 border-2 border-cranberry/40 rounded-2xl p-4 hover:border-cranberry transition-all shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="font-serif font-black text-gold text-3xl md:text-4xl token-glow tracking-tight" style={{ WebkitTextStroke: "0.5px #B8860B" }}>
                          {r.token}
                        </div>
                        <Badge variant="outline" className="border-cranberry text-cranberry bg-cranberry/5 font-semibold text-sm">
                          Waiting
                        </Badge>
                      </div>
                      <div className="mt-1 font-serif font-bold text-cranberry text-xl md:text-2xl truncate">
                        {r.church_name}
                      </div>
                      <div className="text-cranberry/70 text-base md:text-lg font-semibold mt-0.5 truncate">
                        {r.category_name}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </Card>
        </aside>

        {/* Completed */}
        <section className="lg:col-span-12">
          <Card className="bg-white border-4 border-gold rounded-3xl p-5 md:p-7 relative overflow-hidden shadow-2xl" style={{ boxShadow: "0 0 50px rgba(212,175,55,0.4)" }}>
            <Corner pos="top-3 left-3" />
            <Corner pos="top-3 right-3" />
            <Corner pos="bottom-3 left-3" />
            <Corner pos="bottom-3 right-3" />
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Gift className="w-8 h-8 md:w-9 md:h-9 text-cranberry fill-cranberry/30" />
                <div>
                  <h2 className="font-serif font-black text-4xl md:text-5xl text-cranberry leading-tight">
                    Completed
                  </h2>
                  <div className="text-base md:text-lg text-gold font-bold uppercase tracking-widest mt-1" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
                    முடிந்தது
                  </div>
                </div>
              </div>
              <Badge className="bg-gold text-cranberryDark hover:bg-gold font-bold text-lg px-4 py-1" data-testid="public-completed-count">
                {state.completed.length}
              </Badge>
            </div>
            {state.completed.length === 0 ? (
              <div className="text-cranberry/50 italic text-center py-8 text-lg">No completed performances yet</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" data-testid="public-completed-list">
                {state.completed.map((r) => (
                  <div
                    key={r.id}
                    className="bg-gradient-to-br from-cream to-gold/10 border-2 border-gold/50 rounded-2xl p-4 hover:border-cranberry transition-all"
                  >
                    <div className="font-serif font-black text-gold text-3xl md:text-4xl leading-none tracking-tight" style={{ WebkitTextStroke: "0.5px #B8860B" }}>
                      {r.token}
                    </div>
                    <div className="font-serif font-bold text-cranberry text-lg md:text-xl mt-2 truncate">
                      {r.church_name}
                    </div>
                    <div className="text-cranberry/70 text-sm md:text-base font-semibold mt-0.5 truncate">
                      {r.category_name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 text-center text-cream/80 text-base py-6 flex items-center justify-center gap-3">
        <Bell className="w-5 h-5 text-gold animate-twinkle" />
        <span className="font-serif italic font-semibold">Merry Christmas • கிறிஸ்துமஸ் வாழ்த்துக்கள்</span>
        <Sparkles className="w-5 h-5 text-gold animate-twinkle" style={{ animationDelay: "0.4s" }} />
      </footer>
    </div>
  );
}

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
      <Sparkles className="w-6 h-6 text-gold animate-twinkle drop-shadow-[0_0_8px_rgba(212,175,55,0.9)]" />
    </div>
  );
}

function GoldDivider() {
  return (
    <div className="flex items-center justify-center gap-2 my-2">
      <div className="h-[2px] w-12 md:w-20 bg-gradient-to-r from-transparent via-gold to-transparent" />
      <Star className="w-4 h-4 md:w-5 md:h-5 fill-gold text-gold" />
      <div className="h-[2px] w-12 md:w-20 bg-gradient-to-l from-transparent via-gold to-transparent" />
    </div>
  );
}

function NowNextCard({ reg, size = "xl", label, tamil, variant = "primary" }) {
  const isXL = size === "xl";
  const tokenSize = isXL
    ? "text-[9vw] md:text-[7rem] lg:text-[8.5rem]"
    : "text-[6.5vw] md:text-[5rem] lg:text-[6rem]";
  // LARGER church + category sizes
  const churchSize = isXL
    ? "text-4xl md:text-6xl lg:text-7xl"
    : "text-3xl md:text-5xl lg:text-6xl";
  const catSize = isXL
    ? "text-2xl md:text-4xl lg:text-5xl"
    : "text-xl md:text-3xl lg:text-4xl";

  if (!reg) {
    return (
      <Card className="bg-evergreen/50 border-4 border-gold/50 backdrop-blur-md p-8 md:p-12 text-center rounded-3xl shadow-2xl relative overflow-hidden animate-fade-in-up">
        <div className="flex items-center justify-center gap-3 text-gold mb-2">
          <Bell className="w-6 h-6 animate-twinkle" />
          <span className="font-serif italic font-bold text-3xl md:text-4xl tracking-wide">{label}</span>
          <Bell className="w-6 h-6 animate-twinkle" style={{ animationDelay: "0.4s" }} />
        </div>
        <div className="text-cranberry text-xl md:text-2xl mt-1 font-semibold" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
        <div className="text-cream/50 italic mt-6 text-xl">— Waiting for participant —</div>
      </Card>
    );
  }

  // Two distinct heading styles for Now vs Next
  const headingStyle = variant === "primary"
    ? {
        color: "#D4AF37",
        textShadow: "0 0 30px rgba(212,175,55,0.7), 2px 2px 8px rgba(0,0,0,0.6)",
      }
    : {
        color: "#FDFBF7",
        WebkitTextStroke: "1.5px #D4AF37",
        textShadow: "0 3px 12px rgba(212,175,55,0.4)",
      };

  return (
    <Card
      className="bg-gradient-to-br from-evergreen/70 via-evergreenDark/85 to-evergreen/60 border-4 border-gold backdrop-blur-xl p-6 md:p-10 text-center relative overflow-hidden animate-fade-in-up rounded-3xl"
      style={{ boxShadow: "0 0 60px rgba(212,175,55,0.55), 0 20px 60px rgba(0,0,0,0.5), inset 0 0 40px rgba(212,175,55,0.08)" }}
      data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-card`}
    >
      <Corner pos="top-4 left-4" />
      <Corner pos="top-4 right-4" />
      <Corner pos="bottom-4 left-4" />
      <Corner pos="bottom-4 right-4" />

      {/* Heading with jingle bells */}
      <div className="relative flex items-center justify-center gap-3 md:gap-4 mb-2">
        <Bell className="w-8 h-8 md:w-11 md:h-11 text-gold animate-twinkle drop-shadow-[0_0_12px_rgba(212,175,55,0.7)]" />
        <div
          className="font-serif italic font-black text-4xl md:text-6xl lg:text-7xl tracking-wide leading-tight"
          style={headingStyle}
        >
          {label}
        </div>
        <Bell className="w-8 h-8 md:w-11 md:h-11 text-gold animate-twinkle drop-shadow-[0_0_12px_rgba(212,175,55,0.7)]" style={{ animationDelay: "0.5s" }} />
      </div>
      <div className="text-cranberry text-lg md:text-2xl font-bold mb-1" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>{tamil}</div>
      <GoldDivider />

      {/* Big token */}
      <div
        className={`${tokenSize} font-serif font-black text-transparent bg-clip-text leading-[0.95] tracking-tight whitespace-nowrap my-2`}
        style={{
          backgroundImage: "linear-gradient(180deg, #F5D678 0%, #D4AF37 50%, #B8860B 100%)",
          filter: "drop-shadow(0 0 30px rgba(212,175,55,0.75)) drop-shadow(0 4px 12px rgba(0,0,0,0.5))",
        }}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-token`}
      >
        {reg.token}
      </div>

      {/* Church name — LARGE cream serif with gold glow */}
      <div
        className={`${churchSize} font-serif font-black leading-tight mt-4 md:mt-6 px-2`}
        style={{
          color: "#FDFBF7",
          textShadow: "0 0 25px rgba(212,175,55,0.5), 0 4px 12px rgba(0,0,0,0.5)",
        }}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-church`}
      >
        {reg.church_name}
      </div>

      {/* Category — LARGE gold italic */}
      <div
        className={`${catSize} font-sans font-bold text-gold mt-3 tracking-wide italic`}
        style={{ textShadow: "0 2px 10px rgba(212,175,55,0.4)" }}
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
    <div className="min-h-screen bokeh-bg text-cream relative overflow-x-hidden">
      <SnowLayer count={55} color="#FDFBF7" />

      {/* Header */}
      <header className="relative z-10 christmas-lights bg-evergreenDark/85 backdrop-blur-md py-6 px-4 md:px-10 border-b-4 border-gold">
        <div className="max-w-[1800px] mx-auto flex items-center gap-4 md:gap-6">
          <div className="flex-shrink-0 relative">
            <div className="absolute -inset-1 rounded-full bg-gold/40 blur-md animate-pulse-gold" />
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
            <Bell className="w-7 h-7 text-cranberry animate-twinkle drop-shadow-[0_0_10px_rgba(158,27,34,0.8)]" style={{ animationDelay: "0.6s" }} />
            <Gift className="w-7 h-7 fill-cranberry/50 text-gold animate-twinkle" style={{ animationDelay: "0.9s" }} />
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="relative z-10 max-w-[1800px] mx-auto px-4 md:px-10 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* NOW + NEXT */}
        <section className="lg:col-span-8 flex flex-col gap-6 md:gap-8">
          <NowNextCard reg={state.now} label="Now Performing" tamil="இப்போ நடத்துவது" size="xl" variant="primary" />
          <NowNextCard reg={state.next} label="Next" tamil="அடுத்தது" size="md" variant="alt" />
        </section>

        {/* Waiting list */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <Card
            className="bg-gradient-to-b from-evergreen/70 via-evergreenDark/80 to-evergreen/60 border-4 border-gold backdrop-blur-md rounded-3xl p-5 md:p-6 flex-1 min-h-[420px] relative overflow-hidden"
            style={{ boxShadow: "0 0 50px rgba(212,175,55,0.4), 0 20px 40px rgba(0,0,0,0.4)" }}
          >
            <Corner pos="top-3 right-3" />
            <Corner pos="bottom-3 left-3" />

            <div className="text-center mb-3">
              <div className="flex items-center justify-center gap-3">
                <Snowflake className="w-8 h-8 md:w-9 md:h-9 text-gold animate-twinkle" />
                <h2
                  className="font-serif font-black text-4xl md:text-5xl uppercase tracking-wide"
                  style={{ color: "#D4AF37", textShadow: "0 0 20px rgba(212,175,55,0.6), 2px 2px 8px rgba(0,0,0,0.5)" }}
                >
                  Waiting
                </h2>
                <Snowflake className="w-8 h-8 md:w-9 md:h-9 text-gold animate-twinkle" style={{ animationDelay: "0.4s" }} />
              </div>
              <div className="mt-1 text-cranberry font-bold text-lg md:text-xl tracking-widest" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
                காத்திருப்பு பட்டியல்
              </div>
              <GoldDivider />
            </div>

            <div className="flex justify-end mb-2">
              <Badge className="bg-gold text-evergreenDark hover:bg-gold font-bold text-base px-4 py-1 shadow-md" data-testid="public-waiting-count">
                {state.waiting.length} in queue
              </Badge>
            </div>

            <ScrollArea className="h-[420px] pr-2">
              {state.waiting.length === 0 ? (
                <div className="text-cream/50 italic text-center py-10 text-lg">No one in queue</div>
              ) : (
                <ul className="space-y-3" data-testid="public-waiting-list">
                  {state.waiting.map((r) => (
                    <li
                      key={r.id}
                      className="bg-evergreenDark/80 border-2 border-gold/40 rounded-2xl p-4 hover:border-gold transition-all shadow-md"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="font-serif font-black text-3xl md:text-4xl leading-none tracking-tight"
                          style={{
                            color: "#D4AF37",
                            textShadow: "0 0 15px rgba(212,175,55,0.6)",
                          }}
                        >
                          {r.token}
                        </div>
                        <Badge variant="outline" className="border-cranberry text-cranberry bg-cranberry/10 font-semibold text-sm">
                          Waiting
                        </Badge>
                      </div>
                      <div className="mt-2 font-serif font-bold text-cream text-2xl md:text-3xl truncate">
                        {r.church_name}
                      </div>
                      <div className="text-gold text-lg md:text-xl font-semibold italic mt-1 truncate">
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
          <Card
            className="bg-gradient-to-r from-evergreen/60 via-evergreenDark/70 to-evergreen/60 border-4 border-gold backdrop-blur-md rounded-3xl p-5 md:p-7 relative overflow-hidden"
            style={{ boxShadow: "0 0 50px rgba(212,175,55,0.4), 0 20px 40px rgba(0,0,0,0.4)" }}
          >
            <Corner pos="top-3 left-3" />
            <Corner pos="top-3 right-3" />
            <Corner pos="bottom-3 left-3" />
            <Corner pos="bottom-3 right-3" />

            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-4">
                <Gift className="w-9 h-9 md:w-11 md:h-11 text-cranberry fill-cranberry/40" />
                <div>
                  <h2
                    className="font-serif italic font-black text-4xl md:text-5xl leading-none"
                    style={{ color: "#FDFBF7", WebkitTextStroke: "1.5px #D4AF37", textShadow: "0 4px 14px rgba(212,175,55,0.4)" }}
                  >
                    Completed
                  </h2>
                  <div className="mt-2 text-cranberry font-bold text-lg md:text-xl tracking-widest" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
                    முடிந்தது
                  </div>
                </div>
              </div>
              <Badge className="bg-cranberry text-cream hover:bg-cranberry font-bold text-lg px-4 py-1 shadow-md" data-testid="public-completed-count">
                {state.completed.length}
              </Badge>
            </div>
            <GoldDivider />

            {state.completed.length === 0 ? (
              <div className="text-cream/50 italic text-center py-8 text-lg">No completed performances yet</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-3" data-testid="public-completed-list">
                {state.completed.map((r) => (
                  <div
                    key={r.id}
                    className="bg-evergreenDark/80 border-2 border-gold/40 rounded-2xl p-4 hover:border-gold transition-all shadow-md"
                  >
                    <div
                      className="font-serif font-black text-3xl md:text-4xl leading-none tracking-tight"
                      style={{ color: "#D4AF37", textShadow: "0 0 15px rgba(212,175,55,0.6)" }}
                    >
                      {r.token}
                    </div>
                    <div className="font-serif font-bold text-cream text-xl md:text-2xl mt-2 truncate">
                      {r.church_name}
                    </div>
                    <div className="text-gold text-base md:text-lg font-semibold italic mt-1 truncate">
                      {r.category_name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 text-center text-cream/70 text-base py-6 flex items-center justify-center gap-3">
        <Bell className="w-5 h-5 text-gold animate-twinkle" />
        <span className="font-serif italic font-semibold">Merry Christmas • கிறிஸ்துமஸ் வாழ்த்துக்கள்</span>
        <Sparkles className="w-5 h-5 text-cranberry animate-twinkle" style={{ animationDelay: "0.4s" }} />
      </footer>
    </div>
  );
}

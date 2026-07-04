import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, TreePine, Star } from "lucide-react";

function TokenCard({ reg, size = "xl", label, accent = "#D4AF37" }) {
  if (!reg) {
    return (
      <Card className="bg-evergreen/40 border-gold/20 backdrop-blur-md p-8 md:p-12 text-center animate-fade-in-up">
        <div className="text-gold/60 text-2xl font-serif italic">— {label} —</div>
        <div className="text-cream/40 mt-3">Waiting for participant…</div>
      </Card>
    );
  }
  const tokenSize = size === "xl" ? "text-[15vw] md:text-[10rem] lg:text-[12rem]" : "text-6xl md:text-7xl";
  return (
    <Card
      className="bg-evergreen/50 border-2 border-gold/40 backdrop-blur-xl p-6 md:p-10 text-center relative overflow-hidden animate-fade-in-up"
      style={{ boxShadow: `0 0 40px ${accent}30` }}
      data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-card`}
    >
      <div className="text-gold text-sm md:text-base font-sans uppercase tracking-[0.3em] mb-2">{label}</div>
      <div
        className={`${tokenSize} font-serif font-black text-gold token-glow leading-none tracking-tight`}
        data-testid={`public-${label.toLowerCase().replace(/\s+/g, '-')}-token`}
      >
        {reg.token}
      </div>
      <div className="mt-4 md:mt-6 text-cream text-2xl md:text-4xl font-serif">
        {reg.church_name}
      </div>
      <div className="mt-2 text-gold/80 text-lg md:text-2xl font-sans">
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
      <SnowLayer count={35} color="#FDFBF7" />

      {/* Header */}
      <header className="relative z-10 christmas-lights bg-evergreenDark/80 backdrop-blur-md py-6 px-4 md:px-10">
        <div className="max-w-[1800px] mx-auto flex items-center gap-4 md:gap-6">
          <div className="flex-shrink-0">
            <div className="w-14 h-14 md:w-20 md:h-20 rounded-full bg-gold/20 border-2 border-gold flex items-center justify-center">
              {state.settings?.logo_url ? (
                <img src={state.settings.logo_url} alt="logo" className="w-full h-full rounded-full object-cover" />
              ) : (
                <TreePine className="w-8 h-8 md:w-12 md:h-12 text-gold" />
              )}
            </div>
          </div>
          <h1
            className="flex-1 font-serif font-bold text-cream text-xl sm:text-2xl md:text-3xl lg:text-4xl leading-snug"
            style={{ fontFamily: '"Noto Sans Tamil", "Playfair Display", serif' }}
            data-testid="public-event-title"
          >
            {title}
          </h1>
          <div className="hidden md:flex items-center gap-2 text-gold">
            <Star className="w-6 h-6 animate-twinkle" />
            <Sparkles className="w-6 h-6 animate-twinkle" style={{ animationDelay: "0.5s" }} />
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="relative z-10 max-w-[1800px] mx-auto px-4 md:px-10 py-6 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* NOW + NEXT */}
        <section className="lg:col-span-8 flex flex-col gap-6 md:gap-8">
          <TokenCard reg={state.now} label="NOW PERFORMING" size="xl" accent="#D4AF37" />
          <TokenCard reg={state.next} label="NEXT" size="md" accent="#9E1B22" />
        </section>

        {/* Waiting list */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <Card className="bg-evergreen/40 border-gold/30 backdrop-blur-md p-5 md:p-6 flex-1 min-h-[400px]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl md:text-3xl text-gold">Waiting List</h2>
              <Badge className="bg-gold text-evergreenDark hover:bg-gold font-semibold" data-testid="public-waiting-count">
                {state.waiting.length}
              </Badge>
            </div>
            <div className="text-xs uppercase tracking-widest text-cream/50 mb-2" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
              காத்திருப்பு பட்டியல்
            </div>
            <ScrollArea className="h-[420px] pr-2">
              {state.waiting.length === 0 ? (
                <div className="text-cream/50 italic text-center py-10">No one in queue</div>
              ) : (
                <ul className="space-y-2" data-testid="public-waiting-list">
                  {state.waiting.map((r) => (
                    <li key={r.id} className="bg-evergreenDark/60 border border-gold/15 rounded-xl p-3 flex items-center gap-3 hover:border-gold/40 transition-colors">
                      <div className="text-gold font-serif font-bold text-lg md:text-xl min-w-[80px]">{r.token}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-cream font-medium truncate">{r.church_name}</div>
                        <div className="text-cream/60 text-xs">{r.category_name}</div>
                      </div>
                      <Badge variant="outline" className="border-gold/40 text-gold/80">Waiting</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </Card>
        </aside>

        {/* Completed */}
        <section className="lg:col-span-12">
          <Card className="bg-evergreen/30 border-gold/20 backdrop-blur-md p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-serif text-2xl md:text-3xl text-gold">Completed</h2>
                <div className="text-xs uppercase tracking-widest text-cream/50 mt-1" style={{ fontFamily: '"Noto Sans Tamil", "Outfit", sans-serif' }}>
                  முடிந்தது
                </div>
              </div>
              <Badge className="bg-cranberry text-cream hover:bg-cranberry font-semibold" data-testid="public-completed-count">
                {state.completed.length}
              </Badge>
            </div>
            {state.completed.length === 0 ? (
              <div className="text-cream/50 italic text-center py-6">No completed performances yet</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3" data-testid="public-completed-list">
                {state.completed.map((r) => (
                  <div key={r.id} className="bg-evergreenDark/50 border border-gold/15 rounded-xl p-3 flex items-center gap-3">
                    <div className="text-gold/90 font-serif font-bold text-lg min-w-[70px]">{r.token}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-cream/90 text-sm font-medium truncate">{r.church_name}</div>
                      <div className="text-cream/50 text-xs">{r.category_name}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </main>

      <footer className="relative z-10 text-center text-cream/40 text-xs py-6">
        Christmas Competition Management • Live Display
      </footer>
    </div>
  );
}
